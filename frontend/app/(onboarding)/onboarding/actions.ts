'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { apiFetch } from '@/lib/api'

// ── Passo 2 — Dados da paróquia (pároco, onboarding) — cria ou atualiza ──────
export type DadosParoquiaState = { error?: string } | null

export async function criarParoquia(
  _prev: DadosParoquiaState,
  formData: FormData,
): Promise<DadosParoquiaState> {
  const payload = {
    nome:     formData.get('nome')     as string,
    cidade:   formData.get('cidade')   as string,
    diocese:  formData.get('diocese')  as string,
    telefone: formData.get('telefone') as string,
    cnpj:     formData.get('cnpj')     as string || undefined,
    whatsapp: formData.get('whatsapp') as string || undefined,
  }

  try {
    // POST faz upsert: cria se não existe, atualiza se já existe
    await apiFetch('/api/paroquias', { method: 'POST', body: JSON.stringify(payload) })
    return null
  } catch {
    return { error: 'Não foi possível salvar os dados. Tente novamente.' }
  }
}

// Alias mantido para a página de Configurações (usa PATCH diretamente)
export async function salvarDadosParoquia(
  _prev: DadosParoquiaState,
  formData: FormData,
): Promise<DadosParoquiaState> {
  const payload = {
    nome:     formData.get('nome')     as string,
    cidade:   formData.get('cidade')   as string,
    diocese:  formData.get('diocese')  as string,
    telefone: formData.get('telefone') as string,
  }

  try {
    await apiFetch('/api/paroquias', { method: 'PATCH', body: JSON.stringify(payload) })
    return null
  } catch {
    return { error: 'Não foi possível salvar os dados. Tente novamente.' }
  }
}

// ── Passo 2 — Primeiro acesso do coordenador (WhatsApp + nova senha) ─────────
export type PrimeiroAcessoState = { error?: string } | null

export async function salvarPrimeiroAcesso(
  _prev: PrimeiroAcessoState,
  formData: FormData,
): Promise<PrimeiroAcessoState> {
  const username = formData.get('username') as string
  const senha    = formData.get('senha')    as string
  const confirma = formData.get('confirma') as string

  if (senha !== confirma) return { error: 'As senhas não coincidem.' }
  if (senha.length < 8)   return { error: 'A senha deve ter ao menos 8 caracteres.' }

  const digitos = username.replace(/\D/g, '')
  if (digitos.length < 8) return { error: 'Informe um número de WhatsApp válido.' }

  try {
    await apiFetch('/api/usuarios/me', {
      method: 'PATCH',
      body: JSON.stringify({ username: digitos }),
    })
  } catch {
    return { error: 'Não foi possível salvar o número de WhatsApp.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: senha })
  if (error) return { error: 'Não foi possível atualizar a senha. Tente novamente.' }

  return null
}

// Mantido para compatibilidade — não mais usado no wizard, mas disponível
export type TrocaSenhaState = { error?: string } | null

export async function trocarSenha(
  _prev: TrocaSenhaState,
  formData: FormData,
): Promise<TrocaSenhaState> {
  const senha    = formData.get('senha')    as string
  const confirma = formData.get('confirma') as string

  if (senha !== confirma) return { error: 'As senhas não coincidem.' }
  if (senha.length < 8)   return { error: 'A senha deve ter ao menos 8 caracteres.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: senha })
  if (error) return { error: 'Não foi possível atualizar a senha. Tente novamente.' }

  return null
}

// ── Passo 3 — Horários de missa ───────────────────────────────────────────────
export type HorariosState = { error?: string } | null

export async function salvarHorarios(
  horarios: Array<{ dia_semana: number; horario: string }>,
): Promise<HorariosState> {
  try {
    await Promise.all(
      horarios.map((h) =>
        apiFetch('/api/horarios-missa', { method: 'POST', body: JSON.stringify(h) }),
      ),
    )
    return null
  } catch {
    return { error: 'Não foi possível salvar os horários. Tente novamente.' }
  }
}

// ── Passo 4 — Ministérios ─────────────────────────────────────────────────────
// tipo: 'liturgia' como padrão para o piloto — cada ministério terá seu tipo
// correto em versão futura
export type MisteriosState = { error?: string } | null

export async function salvarMisterios(
  nomes: string[],
): Promise<MisteriosState> {
  try {
    await Promise.all(
      nomes.map((nome) =>
        apiFetch('/api/ministerios', {
          method: 'POST',
          body: JSON.stringify({ nome, tipo: 'liturgia' }),
        }),
      ),
    )
    return null
  } catch {
    return { error: 'Não foi possível salvar os ministérios. Tente novamente.' }
  }
}

// ── Passo 5 — Convidar coordenadores ─────────────────────────────────────────
export type ConviteState = { error?: string } | null

export async function convidarCoordenadores(
  coordenadores: Array<{ nome: string; email: string; whatsapp: string; ministerio: string }>,
): Promise<ConviteState> {
  try {
    await Promise.all(
      coordenadores.map((c) =>
        apiFetch('/api/auth/cadastro-coordenador/', {
          method: 'POST',
          body: JSON.stringify({ nome: c.nome, whatsapp: c.whatsapp, ministerio: c.ministerio }),
        }),
      ),
    )
    return null
  } catch {
    return { error: 'Não foi possível enviar alguns convites. Tente novamente.' }
  }
}

// ── Passo 6 — Concluir onboarding ────────────────────────────────────────────
export async function concluirOnboarding(): Promise<void> {
  await apiFetch('/api/onboarding/concluir', { method: 'POST' })
  redirect('/dashboard')
}

// Variante sem redirect — usada quando o componente controla a navegação
export async function marcarOnboardingCompleto(): Promise<void> {
  await apiFetch('/api/onboarding/concluir', { method: 'POST' })
}
