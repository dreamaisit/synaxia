import type { FastifyPluginAsync } from 'fastify'
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { messaging } from '../messaging/index.js'
import { gerarEscalaCiclo } from '../services/fairnessAlgorithm.js'
import { publicarEscalaCiclo } from '../services/publicacaoService.js'
import { buscarLeiturasAELF } from '../services/leiturasService.js'

// ── Helper: buscar e persistir leituras ───────────────────────────────────────

/**
 * Chama a API AELF para a data informada e grava o resultado em celebracoes.
 * Fire-and-forget seguro — nunca lança, loga sucesso e falhas.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function buscarEAtualizarLeituras(supabase: SupabaseClient<any>, celebracaoId: string, data: string): Promise<void> {
  const leituras = await buscarLeiturasAELF(data)
  if (!leituras) return

  await supabase
    .from('celebracoes')
    .update({ leituras_liturgicas: leituras })
    .eq('id', celebracaoId)

  console.log(`[leituras] ${data}: ${leituras}`)
}

// ── Schemas ───────────────────────────────────────────────────────────────────

const CelebracaoSchema = z.object({
  data:       z.string().date(),                          // YYYY-MM-DD
  horario:    z.string().regex(/^\d{2}:\d{2}$/),         // HH:MM
  tipo_missa: z.string().max(100).optional(),
})

const CreateCicloSchema = z.object({
  ministerio_id:            z.string().uuid(),
  nome:                     z.string().min(1).max(100),
  data_inicio:              z.string().date(),
  data_fim:                 z.string().date(),
  deadline_disponibilidade: z.string().date(),
  celebracoes:              z.array(CelebracaoSchema).min(1, 'Informe ao menos uma celebração'),
})

const UpdateCicloSchema = z.object({
  status: z.enum(['fechado']),
})

// ── Helpers ───────────────────────────────────────────────────────────────────

// Verifica que o ciclo existe e pertence à paróquia (via ministério)
async function buscarCicloVerificado(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  cicloId: string,
  paroquiaId: string,
) {
  const { data } = await supabase
    .from('ciclos')
    .select('id, ministerio_id, nome, data_inicio, data_fim, deadline_disponibilidade, status, created_at, ministerios!inner(paroquia_id)')
    .eq('id', cicloId)
    .single()

  if (!data) return null

  const min = data.ministerios as unknown as { paroquia_id: string }
  if (min.paroquia_id !== paroquiaId) return null

  const { ministerios: _, ...ciclo } = data
  return ciclo
}

// Formata data (YYYY-MM-DD) + horario (HH:MM) para exibição: "Dia 23/04/26, Quinta, às 19h"
function formatarCelebracao(data: string, horario: string): string {
  const [ano, mes, dia] = data.split('-').map(Number)
  const date = new Date(ano, mes - 1, dia)
  const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
  const diaSemana  = diasSemana[date.getDay()]
  const [horaStr, minStr] = horario.split(':')
  const diaFmt     = String(dia).padStart(2, '0')
  const mesFmt     = String(mes).padStart(2, '0')
  const horarioFmt = minStr === '00' ? `${horaStr}h` : `${horaStr}:${minStr}`
  return `Dia ${diaFmt}/${mesFmt}, ${diaSemana}, às ${horarioFmt}`
}

// Formata a mensagem de coleta de disponibilidade para um membro
function formatarMensagemColeta(
  nomeMembro: string,
  celebracoes: Array<{ data: string; horario: string; tipo_missa: string | null }>,
): string {
  const lista = celebracoes
    .map((c, i) => {
      const label = formatarCelebracao(c.data, c.horario)
      const tipo = c.tipo_missa ? ` — ${c.tipo_missa}` : ''
      return `${i + 1} - ${label}${tipo}`
    })
    .join('\n')

  return (
    `Olá, ${nomeMembro}! 🙏\n` +
    `Quais celebrações você pode servir este ciclo?\n` +
    `${lista}\n\n` +
    `Responda com os números das celebrações que pode servir, ou escreva livremente.\n` +
    `Ex: 'Posso todas' ou 'Só a 1'`
  )
}

// ── Rotas ─────────────────────────────────────────────────────────────────────

const ciclosRoutes: FastifyPluginAsync = async (fastify) => {
  // Parser scoped: aceita body vazio (Content-Type: application/json sem payload)
  // Fastify rejeita body vazio por padrão; endpoints como /coleta e /lembrete
  // não precisam de body mas o cliente envia o header por convenção.
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    if (!body) {
      done(null, {})
      return
    }
    try {
      done(null, JSON.parse(body as string))
    } catch {
      done(new Error('JSON inválido no body da requisição'))
    }
  })
  // ── GET / ─────────────────────────────────────────────────────────────────
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { ministerio_id } = request.query as { ministerio_id?: string }

    // Busca ministérios da paróquia para filtrar ciclos com segurança
    const { data: ministerios, error: minError } = await request.supabase
      .from('ministerios')
      .select('id')
      .eq('paroquia_id', request.paroquiaId)

    if (minError) throw minError

    const idsMin = (ministerios ?? []).map((m) => m.id)
    if (idsMin.length === 0) return []

    const ids = ministerio_id && idsMin.includes(ministerio_id)
      ? [ministerio_id]
      : idsMin

    const { data, error } = await request.supabase
      .from('ciclos')
      .select('id, ministerio_id, nome, data_inicio, data_fim, deadline_disponibilidade, status, created_at, ministerios(nome)')
      .in('ministerio_id', ids)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data ?? []
  })

  // ── POST / ────────────────────────────────────────────────────────────────
  fastify.post('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = CreateCicloSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { celebracoes, ministerio_id, deadline_disponibilidade, ...cicloData } = result.data

    // Verifica que o ministério pertence à paróquia
    const { data: min, error: minErr } = await request.supabase
      .from('ministerios')
      .select('id')
      .eq('id', ministerio_id)
      .eq('paroquia_id', request.paroquiaId)
      .single()

    if (minErr || !min) {
      return reply.status(404).send({ error: 'Ministério não encontrado.' })
    }

    // Cria o ciclo
    const { data: ciclo, error: cicloErr } = await request.supabase
      .from('ciclos')
      .insert({
        ...cicloData,
        ministerio_id,
        deadline_disponibilidade: `${deadline_disponibilidade}T23:59:59`,
      })
      .select('id, nome, status')
      .single()

    if (cicloErr) throw cicloErr

    // Cria as celebrações
    const celebracoesRows = celebracoes.map((c) => ({
      ciclo_id:   ciclo!.id,
      data:       c.data,
      horario:    c.horario,
      tipo_missa: c.tipo_missa ?? null,
    }))

    const { data: cels, error: celErr } = await request.supabase
      .from('celebracoes')
      .insert(celebracoesRows)
      .select('id, data')

    if (celErr) throw celErr

    // Fire-and-forget: busca leituras para cada celebração sem bloquear a resposta
    for (const cel of cels ?? []) {
      buscarEAtualizarLeituras(request.supabase, cel.id, cel.data).catch(console.warn)
    }

    return reply.status(201).send(ciclo)
  })

  // ── GET /:id ──────────────────────────────────────────────────────────────
  fastify.get('/:id', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const ciclo = await buscarCicloVerificado(request.supabase, id, request.paroquiaId)
    if (!ciclo) return reply.status(404).send({ error: 'Ciclo não encontrado.' })

    // Busca celebrações do ciclo
    const { data: celebracoes, error: celErr } = await request.supabase
      .from('celebracoes')
      .select('id, data, horario, tipo_missa, leituras_liturgicas')
      .eq('ciclo_id', id)
      .order('data')
      .order('horario')

    if (celErr) throw celErr

    const celebracoesData = celebracoes ?? []

    // Busca membros ativos do ministério
    const { data: vinculos, error: vincErr } = await request.supabase
      .from('membro_ministerio')
      .select('membros!inner(id, nome, whatsapp, ativo)')
      .eq('ministerio_id', ciclo.ministerio_id)

    if (vincErr) throw vincErr

    const membros = (vinculos ?? [])
      .map((v) => v.membros as unknown as { id: string; nome: string; whatsapp: string; ativo: boolean })
      .filter((m) => m.ativo)

    // Busca disponibilidades (por celebração, agrupa por membro)
    const celebracaoIds = celebracoesData.map((c) => c.id)
    let disponibilidades: Array<{ membro_id: string; celebracao_id: string; disponivel: boolean; mensagem_bruta: string | null }> = []

    if (celebracaoIds.length > 0) {
      const { data: disps, error: dispErr } = await request.supabase
        .from('disponibilidades')
        .select('membro_id, celebracao_id, disponivel, mensagem_bruta')
        .in('celebracao_id', celebracaoIds)

      if (dispErr) throw dispErr
      disponibilidades = disps ?? []
    }

    // Conjunto de membro_ids que já responderam
    const respondeuIds = new Set(disponibilidades.map((d) => d.membro_id))

    const responderam = membros
      .filter((m) => respondeuIds.has(m.id))
      .map((m) => {
        const resps = disponibilidades.filter((d) => d.membro_id === m.id)
        const disponivelPara = resps.filter((d) => d.disponivel).length
        return {
          ...m,
          disponivel_para: disponivelPara,
          total_celebracoes: celebracoesData.length,
          mensagem_bruta: resps[0]?.mensagem_bruta ?? null,
        }
      })

    const pendentes = membros.filter((m) => !respondeuIds.has(m.id))

    return {
      ...ciclo,
      celebracoes: celebracoesData,
      responderam,
      pendentes,
    }
  })

  // ── PATCH /:id ────────────────────────────────────────────────────────────
  fastify.patch('/:id', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const result = UpdateCicloSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const ciclo = await buscarCicloVerificado(request.supabase, id, request.paroquiaId)
    if (!ciclo) return reply.status(404).send({ error: 'Ciclo não encontrado.' })

    const { data, error } = await request.supabase
      .from('ciclos')
      .update({ status: result.data.status })
      .eq('id', id)
      .select('id, nome, status')
      .single()

    if (error) throw error
    return data
  })

  // ── POST /:id/coleta ──────────────────────────────────────────────────────
  // Dispara mensagem de disponibilidade para todos membros ativos do ministério
  fastify.post('/:id/coleta', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const ciclo = await buscarCicloVerificado(request.supabase, id, request.paroquiaId)
    if (!ciclo) return reply.status(404).send({ error: 'Ciclo não encontrado.' })

    if (ciclo.status !== 'rascunho') {
      return reply.status(409).send({ error: `Coleta só pode ser disparada em ciclos com status "rascunho". Status atual: "${ciclo.status}".` })
    }

    // Busca celebrações
    const { data: celebracoes, error: celErr } = await request.supabase
      .from('celebracoes')
      .select('id, data, horario, tipo_missa')
      .eq('ciclo_id', id)
      .order('data').order('horario')

    if (celErr) throw celErr
    if (!celebracoes || celebracoes.length === 0) {
      return reply.status(422).send({ error: 'Este ciclo não possui celebrações.' })
    }

    // Busca membros ativos do ministério
    const { data: vinculos, error: vincErr } = await request.supabase
      .from('membro_ministerio')
      .select('membros!inner(id, nome, whatsapp, ativo)')
      .eq('ministerio_id', ciclo.ministerio_id)

    if (vincErr) throw vincErr

    const membros = (vinculos ?? [])
      .map((v) => v.membros as unknown as { id: string; nome: string; whatsapp: string; ativo: boolean })
      .filter((m) => m.ativo)

    if (membros.length === 0) {
      return reply.status(422).send({ error: 'Nenhum membro ativo neste ministério.' })
    }

    // Dispara mensagem e persiste log para cada membro
    const erros: string[] = []
    for (const membro of membros) {
      const texto = formatarMensagemColeta(membro.nome, celebracoes)

      try {
        await messaging.sendText(membro.whatsapp, texto)
      } catch (err) {
        erros.push(`${membro.nome}: ${err instanceof Error ? err.message : 'falha no envio'}`)
      }

      // Salva log independentemente do sucesso do envio
      await request.supabase.from('mensagens_whatsapp').insert({
        membro_id: membro.id,
        direcao:   'saida',
        conteudo:  texto,
        tipo:      'disponibilidade',
        status:    erros.some((e) => e.startsWith(membro.nome)) ? 'falhou' : 'enviado',
      })
    }

    // Atualiza status do ciclo para 'coletando'
    await request.supabase.from('ciclos').update({ status: 'coletando' }).eq('id', id)

    return {
      enviados: membros.length - erros.length,
      falhas:   erros.length,
      erros:    erros.length > 0 ? erros : undefined,
    }
  })

  // ── POST /:id/lembrete ────────────────────────────────────────────────────
  // Reenvia mensagem apenas para membros sem disponibilidade registrada
  fastify.post('/:id/lembrete', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const ciclo = await buscarCicloVerificado(request.supabase, id, request.paroquiaId)
    if (!ciclo) return reply.status(404).send({ error: 'Ciclo não encontrado.' })

    if (ciclo.status !== 'coletando') {
      return reply.status(409).send({ error: `Lembrete só pode ser enviado em ciclos com status "coletando". Status atual: "${ciclo.status}".` })
    }

    // Busca celebrações
    const { data: celebracoes, error: celErr } = await request.supabase
      .from('celebracoes')
      .select('id, data, horario, tipo_missa')
      .eq('ciclo_id', id)
      .order('data').order('horario')

    if (celErr) throw celErr

    const celebracoesData = celebracoes ?? []
    const celebracaoIds = celebracoesData.map((c) => c.id)

    // Busca todos membros ativos do ministério
    const { data: vinculos, error: vincErr } = await request.supabase
      .from('membro_ministerio')
      .select('membros!inner(id, nome, whatsapp, ativo)')
      .eq('ministerio_id', ciclo.ministerio_id)

    if (vincErr) throw vincErr

    const membros = (vinculos ?? [])
      .map((v) => v.membros as unknown as { id: string; nome: string; whatsapp: string; ativo: boolean })
      .filter((m) => m.ativo)

    // Descobre quem já respondeu
    let respondeuIds = new Set<string>()
    if (celebracaoIds.length > 0) {
      const { data: disps } = await request.supabase
        .from('disponibilidades')
        .select('membro_id')
        .in('celebracao_id', celebracaoIds)
      respondeuIds = new Set((disps ?? []).map((d) => d.membro_id))
    }

    const pendentes = membros.filter((m) => !respondeuIds.has(m.id))

    if (pendentes.length === 0) {
      return { enviados: 0, mensagem: 'Todos os membros já responderam.' }
    }

    // Envia lembrete para pendentes
    const erros: string[] = []
    for (const membro of pendentes) {
      const texto = formatarMensagemColeta(membro.nome, celebracoesData)

      try {
        await messaging.sendText(membro.whatsapp, texto)
      } catch (err) {
        erros.push(`${membro.nome}: ${err instanceof Error ? err.message : 'falha no envio'}`)
      }

      await request.supabase.from('mensagens_whatsapp').insert({
        membro_id: membro.id,
        direcao:   'saida',
        conteudo:  texto,
        tipo:      'lembrete',
        status:    erros.some((e) => e.startsWith(membro.nome)) ? 'falhou' : 'enviado',
      })
    }

    return {
      enviados: pendentes.length - erros.length,
      falhas:   erros.length,
      erros:    erros.length > 0 ? erros : undefined,
    }
  })
  // ── GET /:id/escala ───────────────────────────────────────────────────────
  // Retorna a escala gerada para o ciclo, com status por linha e lista de membros
  // para o dropdown de troca manual.
  fastify.get('/:id/escala', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const ciclo = await buscarCicloVerificado(request.supabase, id, request.paroquiaId)
    if (!ciclo) return reply.status(404).send({ error: 'Ciclo não encontrado.' })

    if (ciclo.status !== 'escalado' && ciclo.status !== 'publicado') {
      return reply.status(409).send({
        error: `Escala não disponível. Status atual: "${ciclo.status}".`,
      })
    }

    // Busca celebrações ordenadas
    const { data: celebracoes, error: celErr } = await request.supabase
      .from('celebracoes')
      .select('id, data, horario, leituras_liturgicas')
      .eq('ciclo_id', id)
      .order('data')
      .order('horario')

    if (celErr) throw celErr

    const celebracaoIds = (celebracoes ?? []).map((c) => c.id)

    // Busca escalas com id, status e nome do membro
    const { data: escalas, error: escErr } = await request.supabase
      .from('escalas')
      .select('id, celebracao_id, membro_id, status, justificativa_algoritmo, membros(nome)')
      .in('celebracao_id', celebracaoIds)

    if (escErr) throw escErr

    const escalaMap = new Map(
      (escalas ?? []).map((e) => [e.celebracao_id, e]),
    )

    // Busca membros ativos do ministério para o dropdown de troca
    const { data: vinculos, error: vincErr } = await request.supabase
      .from('membro_ministerio')
      .select('membros!inner(id, nome, ativo)')
      .eq('ministerio_id', ciclo.ministerio_id)

    if (vincErr) throw vincErr

    const membros = (vinculos ?? [])
      .map((v) => v.membros as unknown as { id: string; nome: string; ativo: boolean })
      .filter((m) => m.ativo)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

    // Monta itens da escala com escala_id, status e leituras
    const escalaItems = (celebracoes ?? []).map((cel) => {
      const escala = escalaMap.get(cel.id)
      const membro = escala?.membros as unknown as { nome: string } | null
      return {
        escala_id:               escala?.id ?? null,
        celebracao_id:           cel.id,
        data:                    cel.data,
        horario:                 cel.horario,
        leituras_liturgicas:     (cel as { leituras_liturgicas?: string | null }).leituras_liturgicas ?? null,
        membro_id:               escala?.membro_id ?? null,
        nome_membro:             membro?.nome ?? null,
        status:                  escala?.status ?? null,
        justificativa_algoritmo: escala?.justificativa_algoritmo
          ?? 'Sem cobertura — nenhum membro disponível para esta celebração.',
      }
    })

    // Contadores de status (apenas linhas com membro escalado)
    const comMembro = escalaItems.filter((e) => e.membro_id !== null)
    const total_escalados     = comMembro.length
    const vagas_sem_cobertura = escalaItems.filter((e) => e.membro_id === null).length
    const confirmados         = comMembro.filter((e) => e.status === 'confirmado').length
    const pendentes_contagem  = comMembro.filter((e) => e.status === 'pendente').length
    const pediu_troca_contagem = comMembro.filter((e) => e.status === 'pediu_troca').length

    return {
      ciclo_status:       ciclo.status,
      ministerio_id:      ciclo.ministerio_id,
      total_escalados,
      vagas_sem_cobertura,
      confirmados,
      pendentes_contagem,
      pediu_troca_contagem,
      escala:             escalaItems,
      membros,
    }
  })

  // ── POST /:id/publicar-escala ─────────────────────────────────────────────
  // Envia notificação WhatsApp para cada membro escalado e muda status para 'publicado'
  fastify.post('/:id/publicar-escala', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const ciclo = await buscarCicloVerificado(request.supabase, id, request.paroquiaId)
    if (!ciclo) return reply.status(404).send({ error: 'Ciclo não encontrado.' })

    if (ciclo.status !== 'escalado') {
      return reply.status(409).send({
        error: `Publicação só pode ser feita em ciclos com status "escalado". Status atual: "${ciclo.status}".`,
      })
    }

    const resultado = await publicarEscalaCiclo(request.supabase, id)
    return resultado
  })

  // ── POST /:id/gerar-escala ────────────────────────────────────────────────
  // Executa algoritmo de justiça e persiste a escala do ciclo
  fastify.post('/:id/gerar-escala', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const ciclo = await buscarCicloVerificado(request.supabase, id, request.paroquiaId)
    if (!ciclo) return reply.status(404).send({ error: 'Ciclo não encontrado.' })

    if (ciclo.status !== 'fechado') {
      return reply.status(409).send({
        error: `Escala só pode ser gerada em ciclos com status "fechado". Status atual: "${ciclo.status}".`,
      })
    }

    const resultado = await gerarEscalaCiclo(request.supabase, id)
    return resultado
  })
}

export default ciclosRoutes
