'use client'

import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import type { ActionState } from '@/app/(dashboard)/dashboard/membros/actions'

type Ministerio = { id: string; nome: string; tipo: string }

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>
  ministerios: Ministerio[]                     // lista disponível para vínculo
  initialValues?: {
    nome: string
    whatsapp: string
    email: string | null
    ministerio_ids: string[]
  }
  submitLabel?: string
  redirectTo?: string
}

const TIPO_LABEL: Record<string, string> = {
  liturgia:   'Liturgia',
  coral:      'Coral',
  mesce:      'MESCe',
  coroinhas:  'Coroinhas',
  'acólitos': 'Acólitos',
}

export default function FormMembro({
  action,
  ministerios,
  initialValues,
  submitLabel = 'Salvar',
  redirectTo = '/dashboard/membros',
}: Props) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null)
  const router = useRouter()

  useEffect(() => {
    if (state && 'success' in state) {
      router.push(redirectTo)
    }
  }, [state, router, redirectTo])

  return (
    <form action={formAction} className="space-y-5 max-w-lg">
      {/* Nome */}
      <div>
        <label htmlFor="nome" className="block text-sm font-medium text-gray-700">
          Nome completo <span className="text-red-500">*</span>
        </label>
        <input
          id="nome" name="nome" type="text"
          required maxLength={100}
          defaultValue={initialValues?.nome}
          placeholder="Ex: Maria das Graças"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2
                     text-sm shadow-sm focus:border-blue-500 focus:outline-none
                     focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* WhatsApp */}
      <div>
        <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-700">
          WhatsApp <span className="text-red-500">*</span>
        </label>
        <input
          id="whatsapp" name="whatsapp" type="tel"
          required
          defaultValue={initialValues?.whatsapp}
          placeholder="5511999999999 (apenas dígitos com DDI)"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2
                     text-sm shadow-sm focus:border-blue-500 focus:outline-none
                     focus:ring-1 focus:ring-blue-500"
        />
        <p className="mt-1 text-xs text-gray-400">
          Inclua o código do país: 55 11 99999-9999 → <code>5511999999999</code>
        </p>
      </div>

      {/* E-mail (opcional) */}
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
          E-mail <span className="text-gray-400 font-normal">(opcional)</span>
        </label>
        <input
          id="email" name="email" type="email"
          defaultValue={initialValues?.email ?? ''}
          placeholder="maria@exemplo.com"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2
                     text-sm shadow-sm focus:border-blue-500 focus:outline-none
                     focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Ministérios (checkboxes) */}
      {ministerios.length > 0 && (
        <fieldset>
          <legend className="block text-sm font-medium text-gray-700 mb-2">
            Ministérios
          </legend>
          <div className="space-y-2">
            {/* Preserva vínculos a ministérios inativos que não aparecem na lista */}
            {initialValues?.ministerio_ids
              .filter((id) => !ministerios.some((m) => m.id === id))
              .map((id) => (
                <input key={id} type="hidden" name="ministerio_ids" value={id} />
              ))}
            {ministerios
              .filter((m) => (m as unknown as { ativo?: boolean }).ativo !== false)
              .map((m) => (
                <label key={m.id} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    name="ministerio_ids"
                    value={m.id}
                    defaultChecked={initialValues?.ministerio_ids.includes(m.id) ?? false}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600
                               focus:ring-blue-500"
                  />
                  <span>{m.nome}</span>
                  <span className="text-xs text-gray-400">
                    ({TIPO_LABEL[m.tipo] ?? m.tipo})
                  </span>
                </label>
              ))}
          </div>
        </fieldset>
      )}

      {/* Erro */}
      {state && 'error' in state && (
        <p role="alert" className="text-sm text-red-600">{state.error}</p>
      )}

      {/* Ações */}
      <div className="flex gap-3 pt-2">
        <button
          type="submit" disabled={pending}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white
                     shadow-sm hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? 'Salvando…' : submitLabel}
        </button>
        <a
          href={redirectTo}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium
                     text-gray-700 hover:bg-gray-50"
        >
          Cancelar
        </a>
      </div>
    </form>
  )
}
