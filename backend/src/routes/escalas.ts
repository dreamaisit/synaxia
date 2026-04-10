import type { FastifyPluginAsync } from 'fastify'

const escalasRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { data, error } = await request.supabase
      .from('escalas')
      .select('*, ministerio:ministerios(nome)')
      .eq('paroquia_id', request.paroquiaId)
      .order('data', { ascending: false })

    if (error) throw error
    return data
  })
}

export default escalasRoutes
