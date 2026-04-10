// Estende tipos do Fastify para incluir o usuário autenticado no request
import type { SupabaseClient } from '@supabase/supabase-js'

declare module 'fastify' {
  interface FastifyRequest {
    supabase: SupabaseClient
    usuarioId: string
    paroquiaId: string
  }
}

export type TenantContext = {
  usuarioId: string
  paroquiaId: string
}
