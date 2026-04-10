import fp from 'fastify-plugin'
import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'

const authPlugin: FastifyPluginAsync = async (fastify) => {
  // Registra @fastify/jwt usando o segredo JWT do Supabase
  await fastify.register(import('@fastify/jwt'), {
    secret: process.env.SUPABASE_JWT_SECRET!,
  })

  // Decorator reutilizável nas rotas protegidas: fastify.authenticate
  fastify.decorate(
    'authenticate',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify()

        // O JWT do Supabase carrega sub (usuário) e paroquia_id (custom claim)
        const payload = request.user as {
          sub: string
          paroquia_id: string
        }

        if (!payload.paroquia_id) {
          return reply.status(403).send({ error: 'Token sem paroquia_id' })
        }

        request.usuarioId = payload.sub
        request.paroquiaId = payload.paroquia_id
      } catch {
        reply.status(401).send({ error: 'Não autorizado' })
      }
    },
  )
}

// Declara o decorator para o TypeScript reconhecer em FastifyInstance
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>
  }
}

export default fp(authPlugin, { name: 'auth', dependencies: ['supabase'] })
