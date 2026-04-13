import { createClient } from '@/lib/supabase/server'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

/**
 * Fetch autenticado para o backend Fastify.
 * Deve ser chamado apenas em Server Components ou Server Actions.
 * Injeta automaticamente o JWT da sessão Supabase ativa.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const supabase = await createClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const headers: Record<string, string> = {
    // Só emite Content-Type quando há body — evita que Fastify rejeite
    // requests sem payload (ex: POST /coleta, POST /lembrete).
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers as Record<string, string> | undefined),
  }

  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    // Sem cache — dados do dashboard devem ser frescos a cada request
    cache: 'no-store',
  })

  if (!res.ok) {
    throw new Error(`API ${res.status}: ${res.statusText} — ${BASE_URL}${path}`)
  }

  return res.json() as Promise<T>
}
