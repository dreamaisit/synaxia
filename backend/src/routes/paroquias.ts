import type { FastifyPluginAsync } from 'fastify'

const paroquiasRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('paroquias')
      .select('*')
      .eq('id', request.paroquiaId)
      .single()

    if (error) throw error
    return data
  })
}

export default paroquiasRoutes
