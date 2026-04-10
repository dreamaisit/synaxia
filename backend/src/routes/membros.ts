import type { FastifyPluginAsync } from 'fastify'

const membrosRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('membros')
      .select('*')
      .eq('paroquia_id', request.paroquiaId)
      .order('nome')

    if (error) throw error
    return data
  })
}

export default membrosRoutes
