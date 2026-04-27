import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const CreateSchema = z.object({
  dia_semana: z.number().int().min(0).max(6),
  horario:    z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Formato HH:MM'),
})

const horariosMissaRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('horarios_missa')
      .select('id, dia_semana, horario, ativo')
      .eq('paroquia_id', request.paroquiaId)
      .order('dia_semana')
      .order('horario')

    if (error) throw error
    return data ?? []
  })

  fastify.post('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = CreateSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { data, error } = await request.supabase
      .from('horarios_missa')
      .insert({ ...result.data, paroquia_id: request.paroquiaId })
      .select('id, dia_semana, horario, ativo')
      .single()

    if (error) {
      if (error.code === '23505') {
        return reply.status(409).send({ error: 'Horário já cadastrado para este dia.' })
      }
      throw error
    }

    return reply.status(201).send(data)
  })

  fastify.delete('/:id', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const { error } = await request.supabase
      .from('horarios_missa')
      .delete()
      .eq('id', id)
      .eq('paroquia_id', request.paroquiaId)

    if (error) throw error
    return reply.status(204).send()
  })
}

export default horariosMissaRoutes
