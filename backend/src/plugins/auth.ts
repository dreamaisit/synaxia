import fp from 'fastify-plugin'
import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify'

const authPlugin: FastifyPluginAsync = async (fastify) => {
  // Sem registro de @fastify/jwt — validação delegada ao Supabase Auth.
  // Funciona com JWT assimétrico (ECC P-256) e simétrico (HS256).
  fastify.decorate(
    'authenticate',
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const authHeader = request.headers.authorization
        if (!authHeader?.startsWith('Bearer ')) {
          return reply.status(401).send({ error: 'Não autorizado' })
        }

        const token = authHeader.slice(7)

        // Valida o token via Supabase Auth (network call ao projeto Supabase)
        const {
          data: { user },
          error,
        } = await request.supabase.auth.getUser(token)

        if (error || !user) {
          return reply.status(401).send({ error: 'Não autorizado' })
        }

        // Opção B: busca paroquia_id na tabela usuarios com service role
        const { data, error: dbError } = await request.supabase
          .from('usuarios')
          .select('paroquia_id')
          .eq('id', user.id)
          .single()

        if (dbError || !data) {
          return reply
            .status(403)
            .send({ error: 'Usuário não encontrado ou sem paróquia associada.' })
        }

        request.usuarioId  = user.id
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
