import type { FastifyPluginAsync } from 'fastify'
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

// ── Helper de verificação de tenant ───────────────────────────────────────────

/**
 * Busca uma escala pelo id e verifica que pertence à paróquia autenticada
 * (via ministerio_id → ministerios → paroquia_id).
 * Retorna null se não encontrada ou se pertence a outro tenant.
 */
async function buscarEscalaVerificada(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  escalaId:   string,
  paroquiaId: string,
) {
  const { data } = await supabase
    .from('escalas')
    .select('id, membro_id, celebracao_id, ministerio_id, status, justificativa_algoritmo, ministerios!inner(paroquia_id)')
    .eq('id', escalaId)
    .single()

  if (!data) return null

  const min = data.ministerios as unknown as { paroquia_id: string }
  if (min.paroquia_id !== paroquiaId) return null

  const { ministerios: _, ...escala } = data
  return escala
}

// ── Schemas ───────────────────────────────────────────────────────────────────

const TrocarMembroSchema = z.object({
  membro_id: z.string().uuid(),
})

// ── Rotas ─────────────────────────────────────────────────────────────────────

const escalasRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    if (!body) { done(null, {}); return }
    try { done(null, JSON.parse(body as string)) }
    catch { done(new Error('JSON inválido')) }
  })

  // ── GET / ─────────────────────────────────────────────────────────────────
  // Lista escalas do tenant. Query param opcional: ?ministerio_id=uuid
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { ministerio_id } = request.query as { ministerio_id?: string }

    // Busca todos os ministérios da paróquia para filtrar com segurança
    const { data: ministerios, error: minErr } = await request.supabase
      .from('ministerios')
      .select('id')
      .eq('paroquia_id', request.paroquiaId)

    if (minErr) throw minErr

    const idsMin = (ministerios ?? []).map((m) => m.id)
    if (idsMin.length === 0) return []

    const ids = ministerio_id && idsMin.includes(ministerio_id)
      ? [ministerio_id]
      : idsMin

    const { data, error } = await request.supabase
      .from('escalas')
      .select(`
        id,
        membro_id,
        celebracao_id,
        ministerio_id,
        status,
        justificativa_algoritmo,
        created_at,
        ministerios(nome),
        membros(nome),
        celebracoes(data, horario, tipo_missa)
      `)
      .in('ministerio_id', ids)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data ?? []
  })

  // ── PATCH /:id/confirmar ──────────────────────────────────────────────────
  // Coordenador confirma presença de membro escalado (via portal).
  fastify.patch('/:id/confirmar', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const escala = await buscarEscalaVerificada(request.supabase, id, request.paroquiaId)
    if (!escala) return reply.status(404).send({ error: 'Escala não encontrada.' })

    if (escala.status !== 'pendente') {
      return reply.status(409).send({
        error: `Só é possível confirmar escalas com status "pendente". Status atual: "${escala.status}".`,
      })
    }

    const { data, error } = await request.supabase
      .from('escalas')
      .update({ status: 'confirmado' })
      .eq('id', id)
      .select('id, membro_id, celebracao_id, ministerio_id, status, justificativa_algoritmo')
      .single()

    if (error) throw error
    return data
  })

  // ── PATCH /:id/membro ─────────────────────────────────────────────────────
  // Coordenador substitui manualmente o membro escalado.
  // Reseta status para 'pendente' (confirmação anterior não vale mais).
  fastify.patch('/:id/membro', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const result = TrocarMembroSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const escala = await buscarEscalaVerificada(request.supabase, id, request.paroquiaId)
    if (!escala) return reply.status(404).send({ error: 'Escala não encontrada.' })

    // Verifica que o novo membro pertence ao mesmo ministério
    const { data: vinculo, error: vincErr } = await request.supabase
      .from('membro_ministerio')
      .select('membro_id')
      .eq('membro_id', result.data.membro_id)
      .eq('ministerio_id', escala.ministerio_id)
      .single()

    if (vincErr || !vinculo) {
      return reply.status(422).send({
        error: 'Membro não pertence ao ministério desta escala.',
      })
    }

    const { data, error } = await request.supabase
      .from('escalas')
      .update({ membro_id: result.data.membro_id, status: 'pendente' })
      .eq('id', id)
      .select('id, membro_id, celebracao_id, ministerio_id, status, justificativa_algoritmo')
      .single()

    if (error) throw error
    return data
  })
}

export default escalasRoutes
