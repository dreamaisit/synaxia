import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const TIPOS = ['liturgia', 'coral', 'mesce', 'coroinhas', 'acólitos'] as const

const CreateSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório').max(100),
  tipo: z.enum(TIPOS, { error: 'Tipo inválido' }),
})

const UpdateSchema = z
  .object({
    nome: z.string().min(1).max(100).optional(),
    tipo: z.enum(TIPOS).optional(),
    ativo: z.boolean().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  })

const ministeriosRoutes: FastifyPluginAsync = async (fastify) => {
  // ── GET / ─────────────────────────────────────────────────────────
  // Lista ministérios da paróquia. Filtro opcional: ?ativo=true|false
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { ativo } = request.query as { ativo?: string }

    let query = request.supabase
      .from('ministerios')
      .select('id, nome, tipo, ativo, created_at')
      .eq('paroquia_id', request.paroquiaId)
      .order('nome')

    if (ativo === 'true')  query = query.eq('ativo', true)
    if (ativo === 'false') query = query.eq('ativo', false)

    const { data, error } = await query
    if (error) throw error
    return data ?? []
  })

  // ── POST / ────────────────────────────────────────────────────────
  fastify.post('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = CreateSchema.safeParse(request.body)
    if (!result.success) {
      return reply
        .status(400)
        .send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { data, error } = await request.supabase
      .from('ministerios')
      .insert({ ...result.data, paroquia_id: request.paroquiaId })
      .select('id, nome, tipo, ativo, created_at')
      .single()

    if (error) {
      if (error.code === '23505') {
        return reply.status(409).send({ error: 'Já existe um ministério com esse nome.' })
      }
      throw error
    }

    return reply.status(201).send(data)
  })

  // ── PATCH /:id ────────────────────────────────────────────────────
  // Edita nome/tipo ou desativa (ativo: false). Isolamento por paroquia_id.
  fastify.patch('/:id', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const result = UpdateSchema.safeParse(request.body)
    if (!result.success) {
      return reply
        .status(400)
        .send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { data, error } = await request.supabase
      .from('ministerios')
      .update(result.data)
      .eq('id', id)
      .eq('paroquia_id', request.paroquiaId)   // garante isolamento de tenant
      .select('id, nome, tipo, ativo, created_at')
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return reply.status(404).send({ error: 'Ministério não encontrado.' })
      }
      throw error
    }

    return data
  })
}

export default ministeriosRoutes
