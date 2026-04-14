import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { messaging } from '../messaging/index.js'

// ── Tipos públicos ─────────────────────────────────────────────────────────────

export type CelebracaoPublicacao = {
  data:                string        // YYYY-MM-DD
  horario:             string        // HH:MM
  tipo_missa:          string | null
  leituras_liturgicas: string | null
  link_spotify:        string | null
}

export type ResultadoPublicacao = {
  enviados: number
  falhas:   number
  erros?:   string[]
}

// ── Função pura (testável sem DB) ─────────────────────────────────────────────

function formatarDataHora(data: string, horario: string): string {
  const [, mes, dia] = data.split('-').map(Number)
  const [horaStr, minStr] = horario.split(':')
  const diaFmt = String(dia).padStart(2, '0')
  const mesFmt = String(mes).padStart(2, '0')
  const horarioFmt = minStr === '00' ? `${horaStr}h` : `${horaStr}h${minStr}`
  return `${diaFmt}/${mesFmt} às ${horarioFmt}`
}

/**
 * Formata a mensagem de publicação de escala para um membro.
 * Função pura — sem efeitos colaterais.
 */
export function formatarMensagemPublicacao(
  nomeMembro:     string,
  nomeMinisterio: string,
  celebracoes:    CelebracaoPublicacao[],
): string {
  const linhasCel = celebracoes.map((c) => {
    const dataHora = formatarDataHora(c.data, c.horario)
    const tipo     = c.tipo_missa ? ` — ${c.tipo_missa}` : ''
    const leituras = `  Leituras: ${c.leituras_liturgicas ?? 'Em breve'}`
    const spotify  = c.link_spotify ? `\n  Playlist: ${c.link_spotify}` : ''
    return `• ${dataHora}${tipo}\n${leituras}${spotify}`
  })

  return (
    `Olá, ${nomeMembro}! 🙏\n` +
    `Você foi escalado(a) para ${nomeMinisterio}:\n\n` +
    linhasCel.join('\n\n') +
    '\n\n' +
    'Confirme sua presença respondendo:\n' +
    '✅ Confirmo\n' +
    '🔄 Preciso trocar'
  )
}

// ── Serviço com DB ─────────────────────────────────────────────────────────────

/**
 * Cliente Supabase com service role — necessário para ler `membros.whatsapp`
 * (tabela sem policy para authenticated, acessível apenas via service role).
 */
function getServiceSupabase() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

/**
 * Publica a escala de um ciclo:
 * 1. Busca escalas + celebrações + membros (whatsapp)
 * 2. Agrupa celebrações por membro
 * 3. Envia mensagem WhatsApp para cada membro escalado
 * 4. Salva log em mensagens_whatsapp
 * 5. Atualiza status do ciclo para 'publicado'
 */
export async function publicarEscalaCiclo(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  cicloId:  string,
): Promise<ResultadoPublicacao> {
  const serviceSupabase = getServiceSupabase()

  // 1. Busca ciclo com nome do ministério
  const { data: ciclo, error: cicloErr } = await supabase
    .from('ciclos')
    .select('id, ministerio_id, nome, ministerios!inner(nome)')
    .eq('id', cicloId)
    .single()

  if (cicloErr || !ciclo) throw new Error('Ciclo não encontrado.')
  const nomeMinisterio = (ciclo.ministerios as unknown as { nome: string }).nome

  // 2. Busca celebrações do ciclo com campos de conteúdo
  const { data: celebracoes, error: celErr } = await supabase
    .from('celebracoes')
    .select('id, data, horario, tipo_missa, leituras_liturgicas, link_spotify')
    .eq('ciclo_id', cicloId)
    .order('data')
    .order('horario')

  if (celErr) throw celErr
  const cels = celebracoes ?? []
  if (cels.length === 0) throw new Error('O ciclo não possui celebrações.')

  const celebracaoIds = cels.map((c) => c.id)

  // Mapa id → dados completos para lookup rápido
  const celMap = new Map(cels.map((c) => [c.id, c]))

  // 3. Busca escalas com membro_id (membros.whatsapp via service role)
  const { data: escalas, error: escErr } = await serviceSupabase
    .from('escalas')
    .select('id, membro_id, celebracao_id')
    .in('celebracao_id', celebracaoIds)

  if (escErr) throw escErr
  const escalasData = escalas ?? []
  if (escalasData.length === 0) return { enviados: 0, falhas: 0 }

  // 4. Busca dados dos membros escalados (service role — membros não tem RLS para authenticated)
  const membroIds = [...new Set(escalasData.map((e) => e.membro_id))]

  const { data: membros, error: membErr } = await serviceSupabase
    .from('membros')
    .select('id, nome, whatsapp')
    .in('id', membroIds)

  if (membErr) throw membErr

  const membroMap = new Map(
    (membros ?? []).map((m) => [m.id, m]),
  )

  // 5. Agrupa celebrações por membro_id
  const celebracoesPorMembro = new Map<string, CelebracaoPublicacao[]>()
  for (const escala of escalasData) {
    const cel = celMap.get(escala.celebracao_id)
    if (!cel) continue
    if (!celebracoesPorMembro.has(escala.membro_id)) {
      celebracoesPorMembro.set(escala.membro_id, [])
    }
    celebracoesPorMembro.get(escala.membro_id)!.push({
      data:                cel.data,
      horario:             cel.horario,
      tipo_missa:          cel.tipo_missa,
      leituras_liturgicas: cel.leituras_liturgicas,
      link_spotify:        cel.link_spotify,
    })
  }

  // 6. Envia mensagem e salva log para cada membro
  const erros: string[] = []
  let enviados = 0

  for (const [membroId, celsDoMembro] of celebracoesPorMembro) {
    const membro = membroMap.get(membroId)
    if (!membro) continue

    const texto = formatarMensagemPublicacao(membro.nome, nomeMinisterio, celsDoMembro)

    let sucesso = true
    try {
      await messaging.sendText(membro.whatsapp, texto)
      enviados++
    } catch (err) {
      sucesso = false
      erros.push(`${membro.nome}: ${err instanceof Error ? err.message : 'falha no envio'}`)
    }

    // Salva log independentemente do resultado
    await serviceSupabase.from('mensagens_whatsapp').insert({
      membro_id: membroId,
      direcao:   'saida',
      conteudo:  texto,
      tipo:      'notificacao_escala',
      status:    sucesso ? 'enviado' : 'falhou',
    })
  }

  // 7. Atualiza status do ciclo
  await supabase.from('ciclos').update({ status: 'publicado' }).eq('id', cicloId)

  return {
    enviados,
    falhas: erros.length,
    ...(erros.length > 0 ? { erros } : {}),
  }
}
