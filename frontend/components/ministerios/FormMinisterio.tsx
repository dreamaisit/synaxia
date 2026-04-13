'use client'

import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import type { ActionState } from '@/app/(dashboard)/dashboard/ministerios/actions'

const TIPOS = [
  { value: 'liturgia',   label: 'Liturgia' },
  { value: 'coral',      label: 'Coral' },
  { value: 'mesce',      label: 'MESCe' },
  { value: 'coroinhas',  label: 'Coroinhas' },
  { value: 'acólitos',   label: 'Acólitos' },
] as const

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>
  initialValues?: { nome: string; tipo: string }
  submitLabel?: string
  cancelHref?: string
}

export default function FormMinisterio({
  action,
  initialValues,
  submitLabel = 'Salvar',
  cancelHref = '/dashboard/ministerios',
}: Props) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null)
  const router = useRouter()

  // Redireciona para a lista após sucesso
  useEffect(() => {
    if (state && 'success' in state) {
      router.push('/dashboard/ministerios')
    }
  }, [state, router])

  return (
    <form action={formAction} className="space-y-5 max-w-md">
      {/* Nome */}
      <div>
        <label htmlFor="nome" className="block text-sm font-medium text-gray-700">
          Nome <span className="text-red-500">*</span>
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          required
          maxLength={100}
          defaultValue={initialValues?.nome}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2
                     text-sm shadow-sm focus:border-blue-500 focus:outline-none
                     focus:ring-1 focus:ring-blue-500"
          placeholder="Ex: Coral Nossa Senhora"
        />
      </div>

      {/* Tipo */}
      <div>
        <label htmlFor="tipo" className="block text-sm font-medium text-gray-700">
          Tipo <span className="text-red-500">*</span>
        </label>
        <select
          id="tipo"
          name="tipo"
          required
          defaultValue={initialValues?.tipo ?? ''}
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2
                     text-sm shadow-sm focus:border-blue-500 focus:outline-none
                     focus:ring-1 focus:ring-blue-500 bg-white"
        >
          <option value="" disabled>Selecione o tipo…</option>
          {TIPOS.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      {/* Erro */}
      {state && 'error' in state && (
        <p role="alert" className="text-sm text-red-600">{state.error}</p>
      )}

      {/* Ações */}
      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white
                     shadow-sm hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? 'Salvando…' : submitLabel}
        </button>
        <a
          href={cancelHref}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium
                     text-gray-700 hover:bg-gray-50"
        >
          Cancelar
        </a>
      </div>
    </form>
  )
}
