'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'

export type SignInState = { error: string } | null

export async function signIn(
  _prevState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const valor    = formData.get('email')    as string
  const password = formData.get('password') as string

  // Resolve username (WhatsApp) → email real quando não há "@"
  let email = valor
  if (!valor.includes('@')) {
    const res = await fetch(
      `${BASE_URL}/api/auth/resolver-login/?usuario=${encodeURIComponent(valor)}`,
      { cache: 'no-store' },
    )
    if (!res.ok) {
      return { error: 'E-mail ou WhatsApp não encontrado.' }
    }
    const body = await res.json()
    email = body.email
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: 'E-mail, WhatsApp ou senha inválidos.' }
  }

  redirect('/dashboard')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
