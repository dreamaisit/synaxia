import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const UpdateMeSchema = z.object({
  username: z.string().min(8).max(20).optional(),
}).refine(d => Object.keys(d).length > 0, {
  message: 'Informe ao menos um campo para atualizar',
})

const usuariosRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/me', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('usuarios')
      .select('id, nome, email, papel, username, paroquia_id')
      .eq('id', request.usuarioId)
      .single()

    if (error) throw error
    return data
  })

  fastify.patch('/me', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = UpdateMeSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { data, error } = await request.supabase
      .from('usuarios')
      .update(result.data)
      .eq('id', request.usuarioId)
      .select('id, nome, email, papel, username')
      .single()

    if (error) throw error
    return data
  })
}

export default usuariosRoutes
