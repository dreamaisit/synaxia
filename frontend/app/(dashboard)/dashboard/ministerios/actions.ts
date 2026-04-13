'use server'

import { revalidatePath } from 'next/cache'
import { apiFetch } from '@/lib/api'

export type ActionState = { error: string } | { success: true } | null

// ── Criar ──────────────────────────────────────────────────────────
export async function criarMinisterio(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const nome = formData.get('nome') as string
  const tipo = formData.get('tipo') as string

  try {
    await apiFetch('/api/ministerios', {
      method: 'POST',
      body: JSON.stringify({ nome, tipo }),
    })
    revalidatePath('/dashboard/ministerios')
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao criar ministério.'
    return { error: msg.includes('409') ? 'Já existe um ministério com esse nome.' : msg }
  }
}

// ── Editar ─────────────────────────────────────────────────────────
export async function editarMinisterio(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const nome = formData.get('nome') as string
  const tipo = formData.get('tipo') as string

  try {
    await apiFetch(`/api/ministerios/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ nome, tipo }),
    })
    revalidatePath('/dashboard/ministerios')
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao editar ministério.'
    return { error: msg }
  }
}

// ── Desativar / Reativar ────────────────────────────────────────────
export async function toggleAtivoMinisterio(
  id: string,
  ativo: boolean,
): Promise<void> {
  await apiFetch(`/api/ministerios/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ ativo: !ativo }),
  }).catch(() => null)
  revalidatePath('/dashboard/ministerios')
}
