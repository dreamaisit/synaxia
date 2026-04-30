'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export type CadastroState = { error?: string } | null

export async function cadastrar(
  _prev: CadastroState,
  formData: FormData,
): Promise<CadastroState> {
  const nome     = formData.get('nome')     as string
  const email    = formData.get('email')    as string
  const senha    = formData.get('senha')    as string
  const confirma = formData.get('confirma') as string

  if (!nome?.trim())      return { error: 'Nome é obrigatório.' }
  if (senha !== confirma) return { error: 'As senhas não coincidem.' }
  if (senha.length < 8)   return { error: 'A senha deve ter ao menos 8 caracteres.' }

  // Cria usuário via backend (service role — sem confirmação de e-mail no piloto)
  const res = await fetch(`${BASE_URL}/api/auth/cadastro/`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ nome, email, senha }),
    cache:   'no-store',
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    return { error: body.error ?? 'Não foi possível criar a conta. Tente novamente.' }
  }

  // Estabelece sessão no frontend para as server actions do wizard funcionarem
  const supabase = await createClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: senha })
  if (signInError) {
    return { error: 'Conta criada. Acesse em /login para entrar.' }
  }

  redirect('/onboarding')
}
