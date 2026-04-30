'use client'

import { useActionState, useEffect, useRef } from 'react'
import { salvarDadosParoquia, type DadosParoquiaState } from '@/app/(onboarding)/onboarding/actions'

type Props = {
  onAvancar: () => void
}

export default function PassoDadosParoquia({ onAvancar }: Props) {
  const submitted = useRef(false)
  const [state, action, pending] = useActionState<DadosParoquiaState, FormData>(
    salvarDadosParoquia,
    null,
  )

  useEffect(() => {
    if (submitted.current && state === null && !pending) onAvancar()
  }, [state, pending, onAvancar])

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-lg">
      <h2 className="text-xl font-semibold text-[#81090A] mb-1">Dados da paróquia</h2>
      <p className="text-sm text-[#6B5B55] mb-6">
        Essas informações aparecerão na programação litúrgica.
      </p>

      <form action={(fd) => { submitted.current = true; action(fd) }} className="space-y-4">
        <div>
          <label htmlFor="nome" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Nome da paróquia <span className="text-[#81090A]">*</span>
          </label>
          <input
            id="nome" name="nome" type="text" required
            placeholder="Ex: Paróquia São Francisco de Assis"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                       focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
          />
        </div>

        <div>
          <label htmlFor="cidade" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Cidade
          </label>
          <input
            id="cidade" name="cidade" type="text"
            placeholder="Ex: São Paulo"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                       focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
          />
        </div>

        <div>
          <label htmlFor="diocese" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Diocese
          </label>
          <input
            id="diocese" name="diocese" type="text"
            placeholder="Ex: Arquidiocese de São Paulo"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                       focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
          />
        </div>

        <div>
          <label htmlFor="telefone" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Telefone
          </label>
          <input
            id="telefone" name="telefone" type="tel"
            placeholder="Ex: (11) 3333-4444"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                       focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
          />
        </div>

        {state?.error && (
          <p role="alert" className="text-sm text-red-600">{state.error}</p>
        )}

        <button
          type="submit" disabled={pending}
          className="w-full rounded-lg bg-[#81090A] px-6 py-3 text-base font-medium
                     text-white hover:bg-[#6B0808] transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? 'Salvando…' : 'Salvar e continuar'}
        </button>
      </form>
    </div>
  )
}
