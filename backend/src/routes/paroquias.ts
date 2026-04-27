import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const UpdateSchema = z.object({
  nome:     z.string().min(1).max(100).optional(),
  cidade:   z.string().max(100).optional(),
  diocese:  z.string().max(100).optional(),
  telefone: z.string().max(20).optional(),
}).refine(d => Object.keys(d).length > 0, {
  message: 'Informe ao menos um campo para atualizar',
})

const paroquiasRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('paroquias')
      .select('id, nome, cidade, diocese, telefone, onboarding_completo')
      .eq('id', request.paroquiaId)
      .single()

    if (error) throw error
    return data
  })

  fastify.patch('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = UpdateSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { data, error } = await request.supabase
      .from('paroquias')
      .update(result.data)
      .eq('id', request.paroquiaId)
      .select('id, nome, cidade, diocese, telefone, onboarding_completo')
      .single()

    if (error) throw error
    return data
  })
}

export default paroquiasRoutes
