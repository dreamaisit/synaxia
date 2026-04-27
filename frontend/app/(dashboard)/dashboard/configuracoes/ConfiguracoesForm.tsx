'use client'

import { useActionState } from 'react'
import { salvarDadosParoquia, type DadosParoquiaState } from
  '@/app/(onboarding)/onboarding/actions'

type Props = {
  nome: string
  cidade: string
  diocese: string
  telefone: string
  email: string
}

export default function ConfiguracoesForm({ nome, cidade, diocese, telefone, email }: Props) {
  const [state, action, pending] = useActionState<DadosParoquiaState, FormData>(
    salvarDadosParoquia, null,
  )

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-[#6B5B55] mb-1">
          E-mail do pároco
        </label>
        <input
          type="email" value={email} disabled
          className="w-full rounded-lg border border-gray-100 bg-gray-50 px-3 py-2
                     text-sm text-gray-400 cursor-not-allowed"
        />
      </div>

      {[
        { id: 'nome',     label: 'Nome da paróquia', value: nome,     required: true  },
        { id: 'cidade',   label: 'Cidade',           value: cidade,   required: false },
        { id: 'diocese',  label: 'Diocese',          value: diocese,  required: false },
        { id: 'telefone', label: 'Telefone',         value: telefone, required: false },
      ].map(({ id, label, value, required }) => (
        <div key={id}>
          <label htmlFor={id} className="block text-sm font-medium text-[#6B5B55] mb-1">
            {label}{required && <span className="text-[#81090A]"> *</span>}
          </label>
          <input
            id={id} name={id} type="text"
            defaultValue={value} required={required}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                       focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
          />
        </div>
      ))}

      {state === null && !pending && (
        <p className="text-sm text-green-600">Dados salvos com sucesso.</p>
      )}
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">{state.error}</p>
      )}

      <div className="pt-2">
        <button
          type="submit" disabled={pending}
          className="rounded-lg bg-[#81090A] px-6 py-2.5 text-sm font-medium
                     text-white hover:bg-[#6B0808] transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? 'Salvando…' : 'Salvar alterações'}
        </button>
      </div>
    </form>
  )
}
