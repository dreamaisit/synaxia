import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { interpretarDisponibilidade } from '../agents/disponibilidadeAgent.js'
import { messaging } from '../messaging/index.js'
import {
  criarSolicitacaoSubstituicao,
  detectarIntencaoSubstituto,
  processarRespostaSubstituto,
} from './substituicoesService.js'

// Cliente Supabase com service role — acesso sem RLS para o serviço de mensagens.
// Instanciado uma vez, reutilizado em todas as chamadas.
function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

// ── Funções puras (testáveis sem DB) ──────────────────────────────────────────

/**
 * Detecta a intenção de confirmação numa mensagem inbound.
 * Usado quando o membro responde após a publicação da escala.
 *
 * Palavras-chave reconhecidas (case-insensitive):
 *   'confirmar' → contém "confirmo"
 *   'trocar'    → contém "preciso trocar", "quero trocar", "nao posso" ou "não posso"
 *   'desconhecido' → qualquer outra mensagem
 */
export function detectarIntencaoConfirmacao(
  mensagem: string,
): 'confirmar' | 'trocar' | 'desconhecido' {
  const norm = mensagem.toLowerCase()

  if (norm.includes('confirmo')) return 'confirmar'

  if (
    norm.includes('preciso trocar') ||
    norm.includes('quero trocar')   ||
    norm.includes('nao posso')      ||
    norm.includes('não posso')
  ) return 'trocar'

  return 'desconhecido'
}

/**
 * Mensagem de orientação enviada quando o membro responde com texto
 * não reconhecido no contexto de confirmação de escala.
 */
export function formatarMensagemOrientacao(): string {
  return (
    'Por favor, responda com:\n' +
    '✅ *Confirmo* — para confirmar sua presença\n' +
    '🔄 *Preciso trocar* — se não puder comparecer'
  )
}

// ── Helpers de formatação (internos) ─────────────────────────────────────────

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

function formatarAckDisponibilidade(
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

// ── Fluxo de confirmação (ciclo publicado) ────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function processarFluxoConfirmacao(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  membro:   { id: string; nome: string; whatsapp: string },
  ciclo:    { id: string; nome: string; ministerio_id: string },
  conteudo: string,
): Promise<void> {
  // 1. Busca celebrações do ciclo para obter os IDs
  const { data: celebracoes } = await supabase
    .from('celebracoes')
    .select('id')
    .eq('ciclo_id', ciclo.id)

  const celebracaoIds = (celebracoes ?? []).map((c) => c.id)
  if (celebracaoIds.length === 0) return

  // 2. Busca a escala do membro neste ciclo (filtra por ministerio_id do ciclo)
  const { data: escalas } = await supabase
    .from('escalas')
    .select('id, status')
    .eq('membro_id', membro.id)
    .eq('ministerio_id', ciclo.ministerio_id)
    .in('celebracao_id', celebracaoIds)
    .limit(1)

  const escala = escalas?.[0]
  if (!escala) {
    // Membro não foi escalado neste ciclo — ignora silenciosamente
    console.log(
      `[Inbound] ${membro.nome} não tem escala no ciclo publicado "${ciclo.nome}" — ignorando`,
    )
    return
  }

  // 3. Detecta intenção e determina nova resposta
  const intencao = detectarIntencaoConfirmacao(conteudo)

  let textoResposta: string
  let novoStatus: string | null = null

  if (intencao === 'confirmar') {
    novoStatus    = 'confirmado'
    textoResposta = `✅ Presença confirmada! Obrigado, ${membro.nome}. Até lá! 🙏`
  } else if (intencao === 'trocar') {
    novoStatus    = 'pediu_troca'
    textoResposta = `🔄 Recebemos seu pedido de troca, ${membro.nome}. O coordenador será notificado em breve.`
    criarSolicitacaoSubstituicao(supabase, escala.id, membro.id).catch((err) =>
      console.error('[Inbound] Erro ao criar solicitação de substituição:', err),
    )
  } else {
    textoResposta = formatarMensagemOrientacao()
  }

  // 4. Atualiza status da escala (somente quando há novo status)
  if (novoStatus) {
    const { error: updErr } = await supabase
      .from('escalas')
      .update({ status: novoStatus })
      .eq('id', escala.id)

    if (updErr) {
      console.error('[Inbound] Erro ao atualizar status da escala:', updErr)
    } else {
      console.log(
        `[Inbound] ✓ ${membro.nome} → escala "${ciclo.nome}" | status: ${novoStatus}`,
      )
    }
  }

  // 5. Salva mensagem inbound
  await supabase.from('mensagens_whatsapp').insert({
    membro_id: membro.id,
    direcao:   'entrada',
    conteudo,
    tipo:      'resposta_disponibilidade',
    status:    'enviado',
  })

  // 6. Envia resposta ao membro
  try {
    await messaging.sendText(membro.whatsapp, textoResposta)
  } catch (err) {
    console.error('[Inbound] Erro ao enviar resposta de confirmação:', err)
  }

  // 7. Salva resposta outbound
  await supabase.from('mensagens_whatsapp').insert({
    membro_id: membro.id,
    direcao:   'saida',
    conteudo:  textoResposta,
    tipo:      'confirmacao',
    status:    'enviado',
  })
}

// ── Processador principal ─────────────────────────────────────────────────────

/**
 * Processa uma mensagem inbound de WhatsApp.
 *
 * Fluxo:
 *   A) Se existe ciclo 'coletando' → interpreta disponibilidade via IA
 *   B) Se existe ciclo 'publicado'  → processa confirmação/troca
 *   (A tem prioridade sobre B quando ambos existem)
 */
export async function processarMensagemInbound(
  whatsapp:   string,
  conteudo:   string,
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

  // ── Fluxo C: resposta de candidato a substituição (prioridade máxima) ────────
  const { data: subsPendentes } = await supabase
    .from('substituicoes')
    .select('id')
    .eq('substituto_sugerido', membro.id)
    .eq('status', 'pendente')
    .limit(1)

  if (subsPendentes && subsPendentes.length > 0) {
    const intencaoSub = detectarIntencaoSubstituto(conteudo)

    if (intencaoSub === 'desconhecido') {
      const textoOrientacao = 'Por favor, responda com *Sim* ou *Não* para confirmar a substituição. 🙏'
      try {
        await messaging.sendText(membro.whatsapp, textoOrientacao)
      } catch (err) {
        console.error('[Inbound] Erro ao enviar orientação de substituição:', err)
      }
      return
    }

    await processarRespostaSubstituto(supabase, membro.id, intencaoSub)
    return
  }

  // 3a. Ciclo em coleta (prioridade sobre confirmação)
  const { data: ciclosColetando } = await supabase
    .from('ciclos')
    .select('id, nome, ministerio_id')
    .in('ministerio_id', ministerioIds)
    .eq('status', 'coletando')
    .order('created_at', { ascending: false })
    .limit(1)

  const cicloColetando = ciclosColetando?.[0]

  // ── Fluxo A: coleta de disponibilidade ───────────────────────────────────
  if (cicloColetando) {
    const { data: celebracoes } = await supabase
      .from('celebracoes')
      .select('id, data, horario, tipo_missa')
      .eq('ciclo_id', cicloColetando.id)
      .order('data')
      .order('horario')

    if (!celebracoes || celebracoes.length === 0) {
      console.log(`[Inbound] Ciclo ${cicloColetando.nome} sem celebrações — ignorando`)
      return
    }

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

    const disponivelIds   = new Set(agentResult.available_celebrations)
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

    await supabase.from('mensagens_whatsapp').insert({
      membro_id: membro.id,
      direcao:   'entrada',
      conteudo,
      tipo:      'resposta_disponibilidade',
      status:    'enviado',
    })

    const celebracoesDisponiveis = celebracoes.filter((c) => disponivelIds.has(c.id))
    const textoAck = formatarAckDisponibilidade(
      membro.nome,
      cicloColetando.nome,
      celebracoesDisponiveis,
      agentResult.confidence,
    )

    try {
      await messaging.sendText(membro.whatsapp, textoAck)
    } catch (err) {
      console.error('[Inbound] Erro ao enviar confirmação:', err)
    }

    await supabase.from('mensagens_whatsapp').insert({
      membro_id: membro.id,
      direcao:   'saida',
      conteudo:  textoAck,
      tipo:      'confirmacao',
      status:    'enviado',
    })

    console.log(
      `[Inbound] ✓ ${membro.nome} → ciclo "${cicloColetando.nome}" | ` +
      `disponível: ${agentResult.available_celebrations.length} | ` +
      `confidence: ${agentResult.confidence}`,
    )
    return
  }

  // ── Fluxo B: confirmação de escala publicada ──────────────────────────────
  const { data: ciclosPublicados } = await supabase
    .from('ciclos')
    .select('id, nome, ministerio_id')
    .in('ministerio_id', ministerioIds)
    .eq('status', 'publicado')
    .order('created_at', { ascending: false })
    .limit(1)

  const cicloPublicado = ciclosPublicados?.[0]

  if (cicloPublicado) {
    await processarFluxoConfirmacao(supabase, membro, cicloPublicado, conteudo)
    return
  }

  console.log(`[Inbound] Nenhum ciclo ativo para ${membro.nome} — ignorando`)
}
