import type { FastifyPluginAsync } from 'fastify'

// Entrada de mensagens WhatsApp — sem autenticação JWT (valida token próprio)
const webhooksRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post('/whatsapp', async (request, reply) => {
    // Implementação na sessão de WhatsApp
    return reply.status(200).send({ ok: true })
  })
}

export default webhooksRoutes
