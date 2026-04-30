import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const CreateSchema = z.object({
  nome:     z.string().min(1, 'Nome é obrigatório').max(100),
  cidade:   z.string().max(100).optional(),
  diocese:  z.string().max(100).optional(),
  telefone: z.string().max(20).optional(),
  cnpj:     z.string().max(18).optional(),
  whatsapp: z.string().max(20).optional(),
})

const UpdateSchema = z.object({
  nome:     z.string().min(1).max(100).optional(),
  cidade:   z.string().max(100).optional(),
  diocese:  z.string().max(100).optional(),
  telefone: z.string().max(20).optional(),
  cnpj:     z.string().max(18).optional(),
  whatsapp: z.string().max(20).optional(),
}).refine(d => Object.keys(d).length > 0, {
  message: 'Informe ao menos um campo para atualizar',
})

const paroquiasRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('paroquias')
      .select('id, nome, cidade, diocese, telefone, cnpj, whatsapp, onboarding_completo')
      .eq('id', request.paroquiaId)
      .single()

    if (error) throw error
    return data
  })

  // POST — cria nova paróquia e vincula ao usuário (usado no onboarding)
  // Upsert: se usuário já tem paroquia_id, atualiza em vez de criar
  fastify.post('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = CreateSchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    if (request.paroquiaId) {
      // Já tem paróquia — atualiza
      const { data, error } = await request.supabase
        .from('paroquias')
        .update(result.data)
        .eq('id', request.paroquiaId)
        .select('id, nome, cidade, diocese, telefone, cnpj, whatsapp, onboarding_completo')
        .single()

      if (error) throw error
      return data
    }

    // Sem paróquia — cria e vincula ao usuário
    const { data: nova, error: createError } = await request.supabase
      .from('paroquias')
      .insert(result.data)
      .select('id, nome, cidade, diocese, telefone, cnpj, whatsapp, onboarding_completo')
      .single()

    if (createError) throw createError

    const { error: linkError } = await request.supabase
      .from('usuarios')
      .update({ paroquia_id: nova.id })
      .eq('id', request.usuarioId)

    if (linkError) throw linkError

    return reply.status(201).send(nova)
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
      .select('id, nome, cidade, diocese, telefone, cnpj, whatsapp, onboarding_completo')
      .single()

    if (error) throw error
    return data
  })
}

export default paroquiasRoutes
