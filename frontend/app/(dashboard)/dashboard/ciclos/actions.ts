'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { apiFetch } from '@/lib/api'

export type CicloState = { error: string } | { success: true } | null

// ── Criar ciclo ────────────────────────────────────────────────────────────────
export async function criarCiclo(
  _prev: CicloState,
  formData: FormData,
): Promise<CicloState> {
  const ministerio_id            = formData.get('ministerio_id') as string
  const nome                     = formData.get('nome') as string
  const data_inicio              = formData.get('data_inicio') as string
  const data_fim                 = formData.get('data_fim') as string
  const deadline_disponibilidade = formData.get('deadline_disponibilidade') as string

  // Celebrações: campos indexados celebracao_data_N, celebracao_horario_N, celebracao_tipo_missa_N
  const count = Number(formData.get('celebracao_count') ?? 0)
  const celebracoes = []
  for (let i = 0; i < count; i++) {
    const data       = formData.get(`celebracao_data_${i}`) as string
    const horario    = formData.get(`celebracao_horario_${i}`) as string
    const tipo_missa = (formData.get(`celebracao_tipo_missa_${i}`) as string).trim() || undefined
    if (data && horario) {
      celebracoes.push({ data, horario, tipo_missa })
    }
  }

  try {
    const ciclo = await apiFetch<{ id: string }>('/api/ciclos', {
      method: 'POST',
      body: JSON.stringify({
        ministerio_id,
        nome,
        data_inicio,
        data_fim,
        deadline_disponibilidade,
        celebracoes,
      }),
    })
    revalidatePath('/dashboard/ciclos')
    redirect(`/dashboard/ciclos/${ciclo.id}`)
  } catch (err: unknown) {
    // redirect() lança internamente — deixar propagar
    if (err instanceof Error && err.message === 'NEXT_REDIRECT') throw err
    const msg = err instanceof Error ? err.message : 'Erro ao criar ciclo.'
    return { error: msg }
  }
}

// ── Fechar ciclo ───────────────────────────────────────────────────────────────
export async function fecharCiclo(id: string): Promise<void> {
  await apiFetch(`/api/ciclos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'fechado' }),
  }).catch(() => null)
  revalidatePath(`/dashboard/ciclos/${id}`)
  revalidatePath('/dashboard/ciclos')
}

// ── Disparar coleta ────────────────────────────────────────────────────────────
export async function dispararColeta(id: string): Promise<void> {
  await apiFetch(`/api/ciclos/${id}/coleta`, { method: 'POST' }).catch(() => null)
  revalidatePath(`/dashboard/ciclos/${id}`)
}

// ── Enviar lembrete ────────────────────────────────────────────────────────────
export async function enviarLembrete(id: string): Promise<void> {
  await apiFetch(`/api/ciclos/${id}/lembrete`, { method: 'POST' }).catch(() => null)
  revalidatePath(`/dashboard/ciclos/${id}`)
}

// ── Gerar escala ───────────────────────────────────────────────────────────────
export async function gerarEscala(id: string): Promise<void> {
  await apiFetch(`/api/ciclos/${id}/gerar-escala`, { method: 'POST' })
  revalidatePath(`/dashboard/ciclos/${id}`)
  revalidatePath(`/dashboard/ciclos/${id}/escala`)
}

// ── Publicar escala ────────────────────────────────────────────────────────────
export async function publicarEscala(cicloId: string): Promise<void> {
  await apiFetch(`/api/ciclos/${cicloId}/publicar-escala`, { method: 'POST' })
  revalidatePath(`/dashboard/ciclos/${cicloId}`)
  revalidatePath(`/dashboard/ciclos/${cicloId}/escala`)
}

// ── Confirmar escala ───────────────────────────────────────────────────────────
export async function confirmarEscala(escalaId: string, cicloId: string): Promise<void> {
  await apiFetch(`/api/escalas/${escalaId}/confirmar`, { method: 'PATCH' }).catch(() => null)
  revalidatePath(`/dashboard/ciclos/${cicloId}/escala`)
}

// ── Trocar membro escalado ─────────────────────────────────────────────────────
export async function trocarMembroEscala(
  escalaId: string,
  membroId: string,
  cicloId:  string,
): Promise<void> {
  await apiFetch(`/api/escalas/${escalaId}/membro`, {
    method: 'PATCH',
    body:   JSON.stringify({ membro_id: membroId }),
  }).catch(() => null)
  revalidatePath(`/dashboard/ciclos/${cicloId}/escala`)
}

// ── Atualizar leituras de uma celebração ───────────────────────────────────────
export async function atualizarLeituras(celebracaoId: string, cicloId: string): Promise<void> {
  await apiFetch(`/api/celebracoes/${celebracaoId}/atualizar-leituras`, {
    method: 'POST',
  }).catch(() => null)
  revalidatePath(`/dashboard/ciclos/${cicloId}`)
  revalidatePath(`/dashboard/ciclos/${cicloId}/escala`)
}
