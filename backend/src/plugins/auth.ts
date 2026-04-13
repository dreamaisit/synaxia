import fp from 'fastify-plugin'
import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'

const authPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(import('@fastify/jwt'), {
    secret: process.env.SUPABASE_JWT_SECRET!,
  })

  fastify.decorate(
    'authenticate',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify()

        // Opção B: extrai sub do JWT e busca paroquia_id na tabela usuarios
        const payload = request.user as { sub: string }

        const { data, error } = await request.supabase
          .from('usuarios')
          .select('paroquia_id')
          .eq('id', payload.sub)
          .single()

        if (error || !data) {
          return reply
            .status(403)
            .send({ error: 'Usuário não encontrado ou sem paróquia associada.' })
        }

        request.usuarioId  = payload.sub
        request.paroquiaId = data.paroquia_id
      } catch {
        reply.status(401).send({ error: 'Não autorizado' })
      }
    },
  )
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>
  }
}

export default fp(authPlugin, { name: 'auth', dependencies: ['supabase'] })
