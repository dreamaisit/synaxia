import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'

import supabasePlugin from './plugins/supabase.js'
import authPlugin from './plugins/auth.js'

import paroquiasRoutes from './routes/paroquias.js'
import membrosRoutes from './routes/membros.js'
import ministeriosRoutes from './routes/ministerios.js'
import escalasRoutes from './routes/escalas.js'
import webhooksRoutes from './routes/webhooks.js'
import dashboardRoutes from './routes/dashboard.js'
import excecoesRoutes from './routes/excecoes.js'
import ciclosRoutes from './routes/ciclos.js'
import celebracoesRoutes from './routes/celebracoes.js'
import substituicoesRoutes from './routes/substituicoes.js'
import cadastroRoutes            from './routes/cadastro.js'
import cadastroCoordenadorRoutes from './routes/cadastroCoordenador.js'
import usuariosRoutes            from './routes/usuarios.js'
import resolverLoginRoutes       from './routes/resolverLogin.js'
import horariosMissaRoutes from './routes/horariosMissa.js'
import onboardingRoutes    from './routes/onboarding.js'
import { setMessagingImpl } from './messaging/index.js'

export async function buildServer() {
  const fastify = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
    },
  })

  // CORS
  await fastify.register(cors, {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  })

  // Plugins internos (ordem importa: supabase antes de auth)
  await fastify.register(supabasePlugin)
  await fastify.register(authPlugin)

  // Rotas
  await fastify.register(paroquiasRoutes, { prefix: '/api/paroquias' })
  await fastify.register(membrosRoutes, { prefix: '/api/membros' })
  await fastify.register(ministeriosRoutes, { prefix: '/api/ministerios' })
  await fastify.register(escalasRoutes,   { prefix: '/api/escalas' })
  await fastify.register(dashboardRoutes, { prefix: '/api/dashboard' })
  await fastify.register(excecoesRoutes,  { prefix: '/api/excecoes' })
  await fastify.register(ciclosRoutes,       { prefix: '/api/ciclos' })
  await fastify.register(celebracoesRoutes,    { prefix: '/api/celebracoes' })
  await fastify.register(substituicoesRoutes, { prefix: '/api/substituicoes' })
  await fastify.register(cadastroRoutes,            { prefix: '/api/auth/cadastro' })
  await fastify.register(cadastroCoordenadorRoutes, { prefix: '/api/auth/cadastro-coordenador' })
  await fastify.register(usuariosRoutes,            { prefix: '/api/usuarios' })
  await fastify.register(resolverLoginRoutes,        { prefix: '/api/auth/resolver-login' })
  await fastify.register(horariosMissaRoutes, { prefix: '/api/horarios-missa' })
  await fastify.register(onboardingRoutes,    { prefix: '/api/onboarding' })
  await fastify.register(webhooksRoutes,       { prefix: '/webhooks' })

  // Health check
  fastify.get('/health', async () => ({ status: 'ok' }))

  return fastify
}

// Ponto de entrada
if (process.env.NODE_ENV !== 'test') {
  const server = await buildServer()
  await server.listen({
    port: Number(process.env.PORT ?? 3001),
    host: '0.0.0.0',
  })

  // Inicializa Baileys apenas quando WHATSAPP_ENABLED=true.
  // Import dinâmico garante que o módulo baileys.ts (e suas dependências pesadas)
  // não sejam carregados quando WhatsApp está desabilitado.
  // A inicialização é não-bloqueante — o servidor HTTP já está respondendo.
  if (process.env.WHATSAPP_ENABLED === 'true') {
    import('./messaging/baileys.js').then(async ({ BaileysMessagingService }) => {
      const baileys = new BaileysMessagingService()
      await baileys.initialize('./sessions/baileys')
      setMessagingImpl(baileys)
    }).catch((err) => {
      server.log.error({ err }, '[Baileys] Falha ao inicializar — usando MockMessagingService como fallback')
    })
  }
}
