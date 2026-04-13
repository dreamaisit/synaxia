import type { FastifyPluginAsync } from 'fastify'
import { processarMensagemInbound } from '../services/disponibilidadeService.js'

// Entrada de mensagens WhatsApp — sem autenticação JWT.
// O Baileys chama processarMensagemInbound diretamente (via events).
// Este endpoint serve como porta de entrada alternativa (testes manuais,
// futura integração com WhatsApp Business API, etc.).
const webhooksRoutes: FastifyPluginAsync = async (fastify) => {
  // Aceita body vazio (mesmo padrão do ciclosRoutes)
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    if (!body) { done(null, {}); return }
    try { done(null, JSON.parse(body as string)) }
    catch { done(new Error('JSON inválido')) }
  })

  fastify.post('/whatsapp', async (request) => {
    const body = (request.body ?? {}) as {
      from?:    string  // número WhatsApp (somente dígitos)
      message?: string  // texto da mensagem
    }

    const paroquiaId = process.env.PARISH_ID

    if (body.from && body.message && paroquiaId) {
      // fire-and-forget: responde 200 imediatamente, processa em background
      processarMensagemInbound(body.from, body.message, paroquiaId).catch((err) =>
        fastify.log.error({ err }, 'Erro ao processar mensagem inbound via webhook'),
      )
    } else {
      // Log sem rejeitar — webhooks devem sempre retornar 200 para evitar reenvios
      if (!paroquiaId) fastify.log.warn('PARISH_ID não configurado — mensagem webhook ignorada')
    }

    return { ok: true }
  })
}

export default webhooksRoutes
