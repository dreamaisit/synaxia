import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { messaging } from '../messaging/index.js'
import { verificarExcecao } from './fairnessAlgorithm.js'

// ── Tipos ─────────────────────────────────────────────────────────────────────

export type Substituicao = {
  id:                  string
  escala_id:           string
  solicitado_por:      string
  substituto_sugerido: string | null
  status:              'pendente' | 'aceito' | 'recusado'
  created_at:          string
}

export type CandidatoSubstituto = {
  id:            string
  nome:          string
  ultima_escala: string | null   // YYYY-MM-DD; null = nunca serviu
}

// ── Funções puras ─────────────────────────────────────────────────────────────

/**
 * Detecta intenção do candidato ao responder um pedido de substituição.
 *
 * Aceitar  → "sim", "aceito", "topo", "pode ser", "claro", "ok"
 * Recusar  → "não", "nao", "não posso", "recuso", "não consigo"
 */
export function detectarIntencaoSubstituto(
  mensagem: string,
): 'aceitar' | 'recusar' | 'desconhecido' {
  const norm = mensagem.toLowerCase().trim()

  if (
    norm === 'sim'             ||
    norm.includes('aceito')    ||
    norm.includes('topo')      ||
    norm.includes('pode ser')  ||
    norm.includes('claro')     ||
    norm === 'ok'              ||
    norm.startsWith('ok ')
  ) return 'aceitar'

  if (
    norm === 'não'               ||
    norm === 'nao'               ||
    norm.includes('não posso')   ||
    norm.includes('nao posso')   ||
    norm.includes('recuso')      ||
    norm.includes('não consigo') ||
    norm.includes('nao consigo')
  ) return 'recusar'

  return 'desconhecido'
}

export function formatarMensagemPedidoSubstituicao(
  nomeCandidato:  string,
  nomeOriginal:   string,
  nomeMinisterio: string,
  dataHora:       string,
): string {
  return (
    `Olá, ${nomeCandidato}! 🙏\n` +
    `*${nomeOriginal}* não poderá servir em *${nomeMinisterio}* no dia *${dataHora}*.\n\n` +
    `Você toparia substituir?\n` +
    `Responda *Sim* ou *Não*.`
  )
}

function formatarDataHoraMsg(data: string, horario: string): string {
  const [, mes, dia] = data.split('-').map(Number)
  const [horaStr, minStr] = horario.split(':')
  const diaFmt     = String(dia).padStart(2, '0')
  const mesFmt     = String(mes).padStart(2, '0')
  const horarioFmt = minStr === '00' ? `${horaStr}h` : `${horaStr}h${minStr}`
  return `${diaFmt}/${mesFmt} às ${horarioFmt}`
}

// ── Service role Supabase ─────────────────────────────────────────────────────

function getServiceSupabase() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

// ── buscarCandidatosSubstitutos ───────────────────────────────────────────────

/**
 * Retorna membros elegíveis para substituir a escala informada.
 * Elegível = ativo + sem exceção na data + não escalado na mesma celebração + não é o próprio membro.
 * Ordenados por última escala ASC (quem serviu há mais tempo tem prioridade).
 */
export async function buscarCandidatosSubstitutos(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  escalaId: string,
): Promise<CandidatoSubstituto[]> {
  const { data: escala, error: escErr } = await supabase
    .from('escalas')
    .select('id, celebracao_id, ministerio_id, membro_id')
    .eq('id', escalaId)
    .single()

  if (escErr || !escala) throw new Error('Escala não encontrada.')

  const { data: cel } = await supabase
    .from('celebracoes')
    .select('data')
    .eq('id', escala.celebracao_id)
    .single()

  if (!cel) throw new Error('Celebração não encontrada.')

  const { data: vinculos } = await supabase
    .from('membro_ministerio')
    .select(`
      membros!inner(
        id, nome, ativo,
        excecoes_recorrentes(tipo, dia_semana, dia_mes)
      )
    `)
    .eq('ministerio_id', escala.ministerio_id)

  const { data: escalasNaCelebrac } = await supabase
    .from('escalas')
    .select('membro_id')
    .eq('celebracao_id', escala.celebracao_id)

  const jaEscaladosIds = new Set(
    (escalasNaCelebrac ?? []).map((e: { membro_id: string }) => e.membro_id),
  )

  type MembroRaw = {
    id:                   string
    nome:                 string
    ativo:                boolean
    excecoes_recorrentes: Array<{ tipo: string; dia_semana: number | null; dia_mes: number | null }>
  }

  const candidatos = (vinculos ?? [])
    .map((v) => v.membros as unknown as MembroRaw)
    .filter((m) => {
      if (!m.ativo) return false
      if (m.id === escala.membro_id) return false
      if (jaEscaladosIds.has(m.id)) return false
      if (m.excecoes_recorrentes.some((e) => verificarExcecao(e, cel.data))) return false
      return true
    })

  if (candidatos.length === 0) return []

  const candidatoIds = candidatos.map((m) => m.id)

  const { data: historicoRaw } = await supabase
    .from('escalas')
    .select('membro_id, celebracoes!inner(data)')
    .in('membro_id', candidatoIds)

  const ultimaEscalaMap = new Map<string, string>()
  for (const row of historicoRaw ?? []) {
    const dataServico = (row.celebracoes as unknown as { data: string }).data
    const atual = ultimaEscalaMap.get(row.membro_id)
    if (!atual || dataServico > atual) ultimaEscalaMap.set(row.membro_id, dataServico)
  }

  const result: CandidatoSubstituto[] = candidatos.map((m) => ({
    id:            m.id,
    nome:          m.nome,
    ultima_escala: ultimaEscalaMap.get(m.id) ?? null,
  }))

  result.sort((a, b) => {
    if (a.ultima_escala === null && b.ultima_escala === null) return 0
    if (a.ultima_escala === null) return -1
    if (b.ultima_escala === null) return 1
    return a.ultima_escala < b.ultima_escala ? -1 : a.ultima_escala > b.ultima_escala ? 1 : 0
  })

  return result
}

// ── criarSolicitacaoSubstituicao ──────────────────────────────────────────────

/**
 * Cria um registro de substituição pendente para a escala informada.
 * Idempotente: retorna o registro existente se já houver um 'pendente'.
 * Chamado pelo fluxo inbound quando o membro responde "Preciso trocar".
 */
export async function criarSolicitacaoSubstituicao(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  escalaId:        string,
  solicitadoPorId: string,
): Promise<Substituicao> {
  const { data: existente } = await supabase
    .from('substituicoes')
    .select('*')
    .eq('escala_id', escalaId)
    .eq('status', 'pendente')
    .limit(1)

  if (existente && existente.length > 0) return existente[0] as Substituicao

  const { data, error } = await supabase
    .from('substituicoes')
    .insert({ escala_id: escalaId, solicitado_por: solicitadoPorId, status: 'pendente' })
    .select()
    .single()

  if (error) throw error
  return data as Substituicao
}

// ── proporSubstituto ──────────────────────────────────────────────────────────

/**
 * Propõe um substituto para a escala:
 * - Reutiliza substituição 'pendente' sem candidato (se existir); caso contrário cria nova.
 * - Envia mensagem WhatsApp ao candidato.
 * Chamado pelo REST route quando o coordenador escolhe um substituto.
 */
export async function proporSubstituto(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  escalaId:     string,
  substitutoId: string,
): Promise<void> {
  const serviceSupabase = getServiceSupabase()

  // 1. Busca escala com ministério e celebração
  const { data: escala } = await supabase
    .from('escalas')
    .select(`
      id, membro_id,
      ministerios!inner(nome),
      celebracoes!inner(data, horario)
    `)
    .eq('id', escalaId)
    .single()

  if (!escala) throw new Error('Escala não encontrada.')

  const nomeMin  = (escala.ministerios as unknown as { nome: string }).nome
  const cel      = escala.celebracoes as unknown as { data: string; horario: string }
  const dataHora = formatarDataHoraMsg(cel.data, cel.horario)

  // 2. Substituição pendente sem candidato (reutiliza) ou cria nova
  const { data: pendente } = await supabase
    .from('substituicoes')
    .select('id, substituto_sugerido')
    .eq('escala_id', escalaId)
    .eq('status', 'pendente')
    .is('substituto_sugerido', null)
    .limit(1)

  if (pendente && pendente.length > 0) {
    await supabase
      .from('substituicoes')
      .update({ substituto_sugerido: substitutoId })
      .eq('id', pendente[0].id)
  } else {
    const { error: insErr } = await supabase
      .from('substituicoes')
      .insert({
        escala_id:           escalaId,
        solicitado_por:      escala.membro_id,
        substituto_sugerido: substitutoId,
        status:              'pendente',
      })
    if (insErr) throw insErr
  }

  // 3. Nomes e whatsapp via service role (membros.whatsapp é protegido)
  const { data: membros } = await serviceSupabase
    .from('membros')
    .select('id, nome, whatsapp')
    .in('id', [escala.membro_id, substitutoId])

  const original  = (membros ?? []).find((m) => m.id === escala.membro_id)
  const candidato = (membros ?? []).find((m) => m.id === substitutoId)

  if (!candidato?.whatsapp) {
    console.warn('[Substituição] Candidato sem WhatsApp cadastrado — mensagem não enviada')
    return
  }

  // 4. Envia WhatsApp ao candidato
  const mensagem = formatarMensagemPedidoSubstituicao(
    candidato.nome,
    original?.nome ?? 'Um membro',
    nomeMin,
    dataHora,
  )

  try {
    await messaging.sendText(candidato.whatsapp, mensagem)
  } catch (err) {
    console.error('[Substituição] Erro ao enviar WhatsApp ao candidato:', err)
  }

  await serviceSupabase.from('mensagens_whatsapp').insert({
    membro_id: substitutoId,
    direcao:   'saida',
    conteudo:  mensagem,
    tipo:      'notificacao_escala',
    status:    'enviado',
  })

  console.log(`[Substituição] ✓ Pedido enviado a ${candidato.nome} para escala ${escalaId}`)
}

// ── processarRespostaSubstituto ───────────────────────────────────────────────

/**
 * Processa a resposta do candidato (aceitar/recusar) a um pedido de substituição.
 * Chamado pelo fluxo inbound quando o candidato responde via WhatsApp.
 *
 * Se aceitar: troca o membro da escala e notifica ambas as partes.
 * Se recusar: fecha o registro e notifica o candidato; coordenador deve propor outro.
 */
export async function processarRespostaSubstituto(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  membroId: string,
  intencao: 'aceitar' | 'recusar',
): Promise<{ handled: boolean }> {
  const serviceSupabase = getServiceSupabase()

  const { data: subs } = await supabase
    .from('substituicoes')
    .select('id, escala_id, solicitado_por')
    .eq('substituto_sugerido', membroId)
    .eq('status', 'pendente')
    .order('created_at', { ascending: false })
    .limit(1)

  const sub = subs?.[0]
  if (!sub) return { handled: false }

  const { data: escala } = await serviceSupabase
    .from('escalas')
    .select(`
      id, membro_id,
      ministerios!inner(nome),
      celebracoes!inner(data, horario)
    `)
    .eq('id', sub.escala_id)
    .single()

  const nomeMin  = escala ? (escala.ministerios as unknown as { nome: string }).nome : 'ministério'
  const cel      = escala?.celebracoes as unknown as { data: string; horario: string } | undefined
  const dataHora = cel ? formatarDataHoraMsg(cel.data, cel.horario) : ''

  const ids = [membroId, ...(escala?.membro_id ? [escala.membro_id] : [])]
  const { data: membros } = await serviceSupabase
    .from('membros')
    .select('id, nome, whatsapp')
    .in('id', ids)

  const candidato     = (membros ?? []).find((m) => m.id === membroId)
  const membrOriginal = escala?.membro_id
    ? (membros ?? []).find((m) => m.id === escala.membro_id)
    : null

  if (intencao === 'aceitar') {
    if (escala) {
      await serviceSupabase
        .from('escalas')
        .update({ membro_id: membroId, status: 'confirmado' })
        .eq('id', sub.escala_id)
    }

    await supabase
      .from('substituicoes')
      .update({ status: 'aceito' })
      .eq('id', sub.id)

    if (candidato?.whatsapp) {
      const msg = `✅ Substituição confirmada! Você servirá em *${nomeMin}* no dia *${dataHora}*. Obrigado! 🙏`
      try { await messaging.sendText(candidato.whatsapp, msg) } catch { /* não bloqueia */ }
      await serviceSupabase.from('mensagens_whatsapp').insert({
        membro_id: membroId,   direcao: 'saida', conteudo: msg,
        tipo: 'notificacao_escala', status: 'enviado',
      })
    }

    if (membrOriginal?.whatsapp) {
      const msg = `✅ Substituição confirmada! *${candidato?.nome ?? 'Alguém'}* servirá por você em *${nomeMin}* (${dataHora}). 🙏`
      try { await messaging.sendText(membrOriginal.whatsapp, msg) } catch { /* não bloqueia */ }
      await serviceSupabase.from('mensagens_whatsapp').insert({
        membro_id: membrOriginal.id, direcao: 'saida', conteudo: msg,
        tipo: 'notificacao_escala', status: 'enviado',
      })
    }

    console.log(`[Substituição] ✓ ${candidato?.nome} aceitou → escala ${sub.escala_id}`)
  } else {
    await supabase
      .from('substituicoes')
      .update({ status: 'recusado' })
      .eq('id', sub.id)

    if (candidato?.whatsapp) {
      const msg = `Ok, ${candidato.nome}! Entendido. O coordenador será avisado. 🙏`
      try { await messaging.sendText(candidato.whatsapp, msg) } catch { /* não bloqueia */ }
      await serviceSupabase.from('mensagens_whatsapp').insert({
        membro_id: membroId, direcao: 'saida', conteudo: msg,
        tipo: 'notificacao_escala', status: 'enviado',
      })
    }

    console.log(`[Substituição] ✗ ${candidato?.nome} recusou → escala ${sub.escala_id}`)
  }

  return { handled: true }
}
