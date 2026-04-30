import type { FastifyPluginAsync } from 'fastify'

// Rota pública — resolve username (WhatsApp) → email real para o login
const resolverLoginRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async (request, reply) => {
    const { usuario } = request.query as { usuario?: string }

    if (!usuario) {
      return reply.status(400).send({ error: 'Parâmetro usuario é obrigatório.' })
    }

    // Se já é um e-mail, devolve direto
    if (usuario.includes('@')) {
      return { email: usuario }
    }

    // Trata como username (número de WhatsApp — busca apenas dígitos)
    const digitos = usuario.replace(/\D/g, '')
    const { data, error } = await request.supabase
      .from('usuarios')
      .select('email')
      .eq('username', digitos)
      .single()

    if (error || !data) {
      return reply.status(404).send({ error: 'Usuário não encontrado.' })
    }

    return { email: data.email }
  })
}

export default resolverLoginRoutes
