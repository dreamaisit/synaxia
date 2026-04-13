'use server'

import { revalidatePath } from 'next/cache'
import { apiFetch } from '@/lib/api'

export type ExcecaoState = { error: string } | { success: true } | null

export async function criarExcecao(
  membroId: string,
  _prev: ExcecaoState,
  formData: FormData,
): Promise<ExcecaoState> {
  const tipo      = formData.get('tipo')       as string
  const diaSemana = formData.get('dia_semana') as string | null
  const diaMes    = formData.get('dia_mes')    as string | null
  const descricao = (formData.get('descricao') as string).trim() || undefined

  const body: Record<string, unknown> = { tipo }
  if (descricao)  body.descricao  = descricao
  if (diaSemana !== null && diaSemana !== '') body.dia_semana = Number(diaSemana)
  if (diaMes    !== null && diaMes    !== '') body.dia_mes    = Number(diaMes)

  try {
    await apiFetch(`/api/excecoes/membro/${membroId}`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/dashboard/membros/${membroId}`)
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao criar exceção.'
    return { error: msg }
  }
}

export async function removerExcecao(excecaoId: string, membroId: string): Promise<ExcecaoState> {
  try {
    await apiFetch(`/api/excecoes/${excecaoId}`, { method: 'DELETE' })
    revalidatePath(`/dashboard/membros/${membroId}`)
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Erro ao remover exceção.'
    return { error: msg }
  }
}
