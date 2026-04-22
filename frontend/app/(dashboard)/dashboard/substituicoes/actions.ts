'use server'

import { revalidatePath } from 'next/cache'
import { apiFetch } from '@/lib/api'

export async function proporSubstituto(
  escalaId:     string,
  substitutoId: string,
): Promise<void> {
  await apiFetch(`/api/substituicoes/${escalaId}/propor`, {
    method: 'POST',
    body: JSON.stringify({ substituto_id: substitutoId }),
  })
  revalidatePath('/dashboard/substituicoes')
}
