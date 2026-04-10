import fp from 'fastify-plugin'
import { createClient } from '@supabase/supabase-js'
import type { FastifyPluginAsync } from 'fastify'

const supabasePlugin: FastifyPluginAsync = async (fastify) => {
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios')
  }

  // Client com service role — usado internamente pelo backend (sem RLS bypass intencional,
  // mas necessário para operações em nome de membros que não têm sessão Supabase Auth)
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  })

  // Decora cada request com o client — o plugin de auth restringe por paroquia_id
  fastify.decorateRequest('supabase')
  fastify.addHook('onRequest', async (request) => {
    request.supabase = supabase
  })
}

export default fp(supabasePlugin, { name: 'supabase' })
