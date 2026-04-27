import type { FastifyPluginAsync } from 'fastify'

const onboardingRoutes: FastifyPluginAsync = async (fastify) => {
  // Idempotente: pode ser chamado mais de uma vez sem efeito colateral
  fastify.post('/concluir', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('paroquias')
      .update({ onboarding_completo: true })
      .eq('id', request.paroquiaId)
      .select('id, onboarding_completo')
      .single()

    if (error) throw error
    return data
  })
}

export default onboardingRoutes
