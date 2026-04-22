'use server'

import { revalidatePath } from 'next/cache'
import { apiFetch } from '@/lib/api'

export type ActionState = { error: string } | { success: true } | null

// ── Criar ──────────────────────────────────────────────────────────
export async function criarMembro(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const nome     = formData.get('nome')     as string
  const whatsapp = (formData.get('whatsapp') as string).replace(/\D/g, '')
  const email    = (formData.get('email') as string) || null

  // ministerio_ids: checkboxes com name="ministerio_ids"
  const ministerio_ids = formData.getAll('ministerio_ids') as string[]

  try {
    await apiFetch('/api/membros', {
      method: 'POST',
      body: JSON.stringify({ nome, whatsapp, email, ministerio_ids }),
    })
    revalidatePath('/dashboard/membros')
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao criar membro.'
    return {
      error: msg.includes('409')
        ? 'Já existe um membro com esse número WhatsApp nesta paróquia.'
        : msg,
    }
  }
}

// ── Editar ─────────────────────────────────────────────────────────
export async function editarMembro(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const nome           = formData.get('nome')     as string
  const whatsapp       = (formData.get('whatsapp') as string).replace(/\D/g, '')
  const email          = (formData.get('email') as string) || null
  const ministerio_ids = formData.getAll('ministerio_ids') as string[]

  try {
    await apiFetch(`/api/membros/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ nome, whatsapp, email, ministerio_ids }),
    })
    revalidatePath('/dashboard/membros')
    revalidatePath(`/dashboard/membros/${id}`)
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao editar membro.'
    return { error: msg }
  }
}

// ── Desativar / Reativar ────────────────────────────────────────────
export async function toggleAtivoMembro(
  id: string,
  ativo: boolean,
): Promise<void> {
  await apiFetch(`/api/membros/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ ativo: !ativo }),
  }).catch(() => null)
  revalidatePath('/dashboard/membros')
  revalidatePath(`/dashboard/membros/${id}`)
}
