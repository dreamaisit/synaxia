import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const BodySchema = z.object({
  nome:  z.string().min(1, 'Nome é obrigatório').max(100),
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(8, 'Senha deve ter ao menos 8 caracteres'),
})

// Rota pública — sem authenticate. Usada no fluxo de cadastro do pároco.
const cadastroRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post('/', async (request, reply) => {
    const result = BodySchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { nome, email, senha } = result.data

    // Cria usuário no Supabase Auth sem exigir confirmação de e-mail (piloto)
    const { data: authData, error: authError } = await request.supabase.auth.admin.createUser({
      email,
      password:      senha,
      user_metadata: { full_name: nome },
      email_confirm: true,
    })

    if (authError) {
      const msg = authError.message.includes('already registered')
        ? 'Este e-mail já está cadastrado.'
        : 'Não foi possível criar a conta. Tente novamente.'
      return reply.status(400).send({ error: msg })
    }

    // Insere linha em usuarios com papel 'paroco' e paroquia_id nulo
    const { error: dbError } = await request.supabase
      .from('usuarios')
      .insert({
        id:          authData.user.id,
        nome:        nome,
        email:       email,
        papel:       'paroco',
        paroquia_id: null,
      })

    if (dbError) {
      fastify.log.error({ dbError }, 'Erro ao inserir usuário no banco')
      // Rollback: remove o usuário do Auth para não deixar órfão
      await request.supabase.auth.admin.deleteUser(authData.user.id)
      return reply.status(500).send({ error: 'Erro ao registrar usuário. Tente novamente.' })
    }

    return reply.status(201).send({ id: authData.user.id })
  })
}

export default cadastroRoutes
