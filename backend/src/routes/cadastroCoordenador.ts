import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { messaging } from '../messaging/index.js'

const BodySchema = z.object({
  nome:       z.string().min(1),
  whatsapp:   z.string().min(8),
  ministerio: z.string().min(1),
})

function gerarSenhaTemporaria(length = 8): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

const cadastroCoordenadorRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = BodySchema.safeParse(request.body)
    if (!result.success) {
      return reply.status(400).send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { nome, whatsapp, ministerio } = result.data
    const digitos = whatsapp.replace(/\D/g, '')
    const email   = `${digitos}@synaxia.app`
    const senha   = gerarSenhaTemporaria()

    // Busca nome da paróquia para a mensagem
    const { data: paroquia } = await request.supabase
      .from('paroquias')
      .select('nome')
      .eq('id', request.paroquiaId)
      .single()

    const { data: authData, error: authError } = await request.supabase.auth.admin.createUser({
      email,
      password:      senha,
      user_metadata: { full_name: nome },
      email_confirm: true,
    })

    if (authError) {
      const msg = authError.message.includes('already registered')
        ? 'Este coordenador já possui cadastro.'
        : 'Não foi possível criar o acesso do coordenador.'
      return reply.status(400).send({ error: msg })
    }

    const { error: dbError } = await request.supabase
      .from('usuarios')
      .insert({
        id:          authData.user.id,
        nome,
        email,
        papel:       'coordenador',
        paroquia_id: request.paroquiaId,
        username:    digitos,
      })

    if (dbError) {
      fastify.log.error({ dbError }, 'Erro ao inserir coordenador no banco')
      await request.supabase.auth.admin.deleteUser(authData.user.id)
      return reply.status(500).send({ error: 'Erro ao registrar coordenador.' })
    }

    // Envia convite via WhatsApp (MockMessagingService em dev, Baileys em produção)
    const nomeParoquia = paroquia?.nome ?? 'sua paróquia'
    const mensagem =
      `Olá ${nome}! 👋\n` +
      `Você foi convidado(a) para coordenar *${ministerio}* na *${nomeParoquia}* pelo Synaxia.\n\n` +
      `Acesse: ${process.env.FRONTEND_URL ?? 'http://localhost:3000'}/login\n` +
      `Usuário: ${digitos}\n` +
      `Senha temporária: ${senha}\n\n` +
      `No primeiro acesso, você criará seu usuário e nova senha. 🙏`

    await messaging.sendText(digitos, mensagem).catch((err) => {
      fastify.log.warn({ err }, 'Falha ao enviar WhatsApp de convite — prosseguindo mesmo assim')
    })

    return reply.status(201).send({ id: authData.user.id, email })
  })
}

export default cadastroCoordenadorRoutes
