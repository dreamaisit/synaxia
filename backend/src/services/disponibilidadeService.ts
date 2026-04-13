import { createClient } from '@supabase/supabase-js'
import { interpretarDisponibilidade } from '../agents/disponibilidadeAgent.js'
import { messaging } from '../messaging/index.js'

// Cliente Supabase com service role — acesso sem RLS para o serviço de mensagens.
// Instanciado uma vez, reutilizado em todas as chamadas.
function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

// ── Helpers de formatação ─────────────────────────────────────────────────────

function formatarDataCurt(data: string, horario: string): string {
  const [ano, mes, dia] = data.split('-').map(Number)
  const date = new Date(ano, mes - 1, dia)
  const diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
  const diaSemana = diasSemana[date.getDay()]
  const [hora] = horario.split(':')
  const diaFmt = String(dia).padStart(2, '0')
  const mesFmt = String(mes).padStart(2, '0')
  return `${diaSemana} ${hora}h (${diaFmt}/${mesFmt})`
}

function formatarConfirmacao(
  nomeMembro: string,
  nomeCiclo: string,
  celebracoesDisponiveis: Array<{ data: string; horario: string; tipo_missa: string | null }>,
  confidence: 'high' | 'medium' | 'low',
): string {
  const prefixo =
    confidence === 'low'
      ? `Recebi sua mensagem, ${nomeMembro}! ⚠️\nNão consegui entender completamente. ` +
        `Um coordenador irá revisar sua disponibilidade para o ciclo *${nomeCiclo}*.\n`
      : `Recebido! ✅ Registrei sua disponibilidade para o ciclo *${nomeCiclo}*.\n`

  if (celebracoesDisponiveis.length === 0) {
    return `${prefixo}Registramos que você não poderá servir neste ciclo.\nObrigado pela resposta! 🙏`
  }

  const lista = celebracoesDisponiveis
    .map((c) => {
      const label = formatarDataCurt(c.data, c.horario)
      const tipo = c.tipo_missa ? ` — ${c.tipo_missa}` : ''
      return `• ${label}${tipo}`
    })
    .join('\n')

  return `${prefixo}Você estará disponível em:\n${lista}\nObrigado pelo seu serviço! 🙏`
}

// ── Processador principal ─────────────────────────────────────────────────────

/**
 * Processa uma mensagem inbound de WhatsApp:
 * 1. Identifica o membro pelo número
 * 2. Encontra o ciclo ativo do ministério
 * 3. Interpreta a disponibilidade via IA
 * 4. Salva disponibilidades + mensagens
 * 5. Envia confirmação ao membro
 */
export async function processarMensagemInbound(
  whatsapp: string,
  conteudo: string,
  paroquiaId: string,
): Promise<void> {
  const supabase = getSupabase()

  // 1. Identifica o membro
  const { data: membro } = await supabase
    .from('membros')
    .select('id, nome, whatsapp')
    .eq('whatsapp', whatsapp)
    .eq('paroquia_id', paroquiaId)
    .eq('ativo', true)
    .single()

  if (!membro) {
    console.log(`[Inbound] Número ${whatsapp} não encontrado na paróquia ${paroquiaId} — ignorando`)
    return
  }

  // 2. Busca ministérios do membro
  const { data: vinculos } = await supabase
    .from('membro_ministerio')
    .select('ministerio_id')
    .eq('membro_id', membro.id)

  const ministerioIds = (vinculos ?? []).map((v) => v.ministerio_id)
  if (ministerioIds.length === 0) {
    console.log(`[Inbound] Membro ${membro.nome} não tem ministérios — ignorando`)
    return
  }

  // 3. Busca ciclo ativo (status = 'coletando') mais recente dos ministérios do membro
  const { data: ciclos } = await supabase
    .from('ciclos')
    .select('id, nome, ministerio_id')
    .in('ministerio_id', ministerioIds)
    .eq('status', 'coletando')
    .order('created_at', { ascending: false })
    .limit(1)

  const ciclo = ciclos?.[0]
  if (!ciclo) {
    console.log(`[Inbound] Nenhum ciclo ativo para ${membro.nome} — ignorando`)
    return
  }

  // 4. Busca celebrações do ciclo
  const { data: celebracoes } = await supabase
    .from('celebracoes')
    .select('id, data, horario, tipo_missa')
    .eq('ciclo_id', ciclo.id)
    .order('data')
    .order('horario')

  if (!celebracoes || celebracoes.length === 0) {
    console.log(`[Inbound] Ciclo ${ciclo.nome} sem celebrações — ignorando`)
    return
  }

  // 5. Interpreta disponibilidade via IA
  let agentResult
  try {
    agentResult = await interpretarDisponibilidade(conteudo, celebracoes)
  } catch (err) {
    console.error('[Inbound] Erro no agente IA:', err)
    return
  }

  if (agentResult.confidence === 'low') {
    console.warn(
      `[Inbound] Baixa confiança na interpretação de "${membro.nome}": ${agentResult.raw_interpretation}`,
    )
  }

  // 6. Salva disponibilidades (upsert — membro pode reenviar)
  const disponivelIds = new Set(agentResult.available_celebrations)
  const indisponivelIds = new Set(agentResult.unavailable_celebrations)

  const rows = celebracoes
    .filter((c) => disponivelIds.has(c.id) || indisponivelIds.has(c.id))
    .map((c) => ({
      membro_id:      membro.id,
      celebracao_id:  c.id,
      disponivel:     disponivelIds.has(c.id),
      origem:         'whatsapp' as const,
      mensagem_bruta: conteudo,
    }))

  if (rows.length > 0) {
    const { error: upsertErr } = await supabase
      .from('disponibilidades')
      .upsert(rows, { onConflict: 'membro_id,celebracao_id' })

    if (upsertErr) {
      console.error('[Inbound] Erro ao salvar disponibilidades:', upsertErr)
    }
  }

  // 7. Salva mensagem inbound
  await supabase.from('mensagens_whatsapp').insert({
    membro_id: membro.id,
    direcao:   'entrada',
    conteudo,
    tipo:      'resposta_disponibilidade',
    status:    'enviado',
  })

  // 8. Monta e envia confirmação
  const celebracoesDisponiveis = celebracoes.filter((c) => disponivelIds.has(c.id))
  const textoConfirmacao = formatarConfirmacao(
    membro.nome,
    ciclo.nome,
    celebracoesDisponiveis,
    agentResult.confidence,
  )

  try {
    await messaging.sendText(membro.whatsapp, textoConfirmacao)
  } catch (err) {
    console.error('[Inbound] Erro ao enviar confirmação:', err)
  }

  // 9. Salva mensagem outbound de confirmação
  await supabase.from('mensagens_whatsapp').insert({
    membro_id: membro.id,
    direcao:   'saida',
    conteudo:  textoConfirmacao,
    tipo:      'confirmacao',
    status:    'enviado',
  })

  console.log(
    `[Inbound] ✓ ${membro.nome} → ciclo "${ciclo.nome}" | ` +
    `disponível: ${agentResult.available_celebrations.length} | ` +
    `confidence: ${agentResult.confidence}`,
  )
}
