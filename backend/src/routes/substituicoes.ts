import type { FastifyPluginAsync } from 'fastify'
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { buscarCandidatosSubstitutos, proporSubstituto } from '../services/substituicoesService.js'

// ── Helper de tenant ──────────────────────────────────────────────────────────

async function verificarEscala(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  escalaId:   string,
  paroquiaId: string,
) {
  const { data } = await supabase
    .from('escalas')
    .select('id, status, ministerios!inner(paroquia_id)')
    .eq('id', escalaId)
    .single()

  if (!data) return null
  const min = data.ministerios as unknown as { paroquia_id: string }
  if (min.paroquia_id !== paroquiaId) return null

  const { ministerios: _, ...escala } = data as typeof data & { ministerios: unknown }
  return escala as { id: string; status: string }
}

// ── Schemas ───────────────────────────────────────────────────────────────────

const ProporSchema = z.object({
  substituto_id: z.string().uuid(),
})

// ── Rotas ─────────────────────────────────────────────────────────────────────

const substituicoesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    if (!body) { done(null, {}); return }
    try { done(null, JSON.parse(body as string)) }
    catch { done(new Error('JSON inválido')) }
  })

  // ── GET / ─────────────────────────────────────────────────────────────────
  // Lista escalas com status 'pediu_troca' da paróquia + info da última substituição.
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const paroquiaId = request.paroquiaId

    const { data: mins } = await request.supabase
      .from('ministerios')
      .select('id')
      .eq('paroquia_id', paroquiaId)

    const idsMin = (mins ?? []).map((m: { id: string }) => m.id)
    if (idsMin.length === 0) return []

    const { data: escalas, error } = await request.supabase
      .from('escalas')
      .select(`
        id, status,
        membros(id, nome),
        ministerios(nome),
        celebracoes(data, horario, tipo_missa),
        substituicoes(id, status, substituto_sugerido, created_at)
      `)
      .eq('status', 'pediu_troca')
      .in('ministerio_id', idsMin)
      .order('created_at', { ascending: false })

    if (error) throw error
    if (!escalas || escalas.length === 0) return []

    // Enriquece com o nome do substituto sugerido (se houver)
    type SubRaw = { id: string; status: string; substituto_sugerido: string | null; created_at: string }

    const substitutoIds = escalas
      .flatMap((e) => (e.substituicoes as SubRaw[]))
      .map((s) => s.substituto_sugerido)
      .filter((id): id is string => id !== null)

    const nomeMap = new Map<string, string>()
    if (substitutoIds.length > 0) {
      const { data: membros } = await request.supabase
        .from('membros')
        .select('id, nome')
        .in('id', substitutoIds)
      ;(membros ?? []).forEach((m: { id: string; nome: string }) => nomeMap.set(m.id, m.nome))
    }

    return escalas.map((e) => ({
      ...e,
      substituicoes: (e.substituicoes as SubRaw[])
        .map((s) => ({
          ...s,
          substituto_nome: s.substituto_sugerido ? (nomeMap.get(s.substituto_sugerido) ?? null) : null,
        }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    }))
  })

  // ── GET /candidatos/:escalaId ─────────────────────────────────────────────
  // Retorna membros elegíveis ordenados por algoritmo de justiça.
  fastify.get(
    '/candidatos/:escalaId',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const { escalaId } = request.params as { escalaId: string }

      const escala = await verificarEscala(request.supabase, escalaId, request.paroquiaId)
      if (!escala) return reply.status(404).send({ error: 'Escala não encontrada.' })

      const candidatos = await buscarCandidatosSubstitutos(request.supabase, escalaId)
      return candidatos
    },
  )

  // ── POST /:escalaId/propor ────────────────────────────────────────────────
  // Coordenador escolhe um substituto e envia WhatsApp ao candidato.
  fastify.post(
    '/:escalaId/propor',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const { escalaId } = request.params as { escalaId: string }

      const parsed = ProporSchema.safeParse(request.body)
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.issues })
      }

      const escala = await verificarEscala(request.supabase, escalaId, request.paroquiaId)
      if (!escala) return reply.status(404).send({ error: 'Escala não encontrada.' })

      if (escala.status !== 'pediu_troca') {
        return reply.status(409).send({ error: 'Esta escala não está com pedido de troca ativo.' })
      }

      await proporSubstituto(request.supabase, escalaId, parsed.data.substituto_id)
      return { ok: true }
    },
  )
}

export default substituicoesRoutes
