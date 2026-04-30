'use client'

import { useState } from 'react'
import { salvarMisterios } from '@/app/(onboarding)/onboarding/actions'

const MINISTERIOS_PADRAO = [
  'CPP',
  'CAEP',
  'Pastoral Catequética',
  'Pastoral do Batismo',
  'Pastoral Familiar',
  'Pastoral da Juventude',
  'Pastoral Litúrgica',
  'Coros Litúrgicos',
  'MESCE',
  'Coroinhas',
  'Acólitos',
  'Vicentinos',
  'Pastoral do Dízimo',
  'PASCOM',
]

type Props = {
  onAvancar: (selecionados: string[]) => void
}

export default function PassoMisterios({ onAvancar }: Props) {
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set())
  const [erro, setErro]                 = useState<string | null>(null)
  const [salvando, setSalvando]         = useState(false)

  function toggle(nome: string) {
    setSelecionados((prev) => {
      const next = new Set(prev)
      next.has(nome) ? next.delete(nome) : next.add(nome)
      return next
    })
  }

  function toggleTodos() {
    setSelecionados((prev) =>
      prev.size === MINISTERIOS_PADRAO.length
        ? new Set()
        : new Set(MINISTERIOS_PADRAO),
    )
  }

  async function handleSalvar() {
    setSalvando(true)
    setErro(null)
    if (selecionados.size > 0) {
      const result = await salvarMisterios(Array.from(selecionados))
      if (result?.error) {
        setErro(result.error)
        setSalvando(false)
        return
      }
    }
    onAvancar(Array.from(selecionados))
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-lg">
      <h2 className="text-xl font-semibold text-[#81090A] mb-1">
        Ministérios ativos
      </h2>
      <p className="text-sm text-[#6B5B55] mb-6">
        Selecione os ministérios que sua paróquia possui.
        Você poderá ativar ou desativar mais tarde.
      </p>

      <div className="flex justify-end mb-2">
        <button
          type="button"
          onClick={toggleTodos}
          className="text-xs border border-[#81090A] text-[#81090A] rounded-lg px-3 py-1
                     hover:bg-[#81090A]/5 transition-colors"
        >
          {selecionados.size === MINISTERIOS_PADRAO.length ? 'Desmarcar todos' : 'Selecionar todos'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-6">
        {MINISTERIOS_PADRAO.map((nome) => {
          const ativo = selecionados.has(nome)
          return (
            <button
              key={nome}
              type="button"
              onClick={() => toggle(nome)}
              className={[
                'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm text-left transition-colors',
                ativo
                  ? 'border-[#81090A] bg-[#81090A]/5 text-[#81090A] font-medium'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300',
              ].join(' ')}
            >
              <span className={[
                'w-4 h-4 rounded flex-shrink-0 flex items-center justify-center border',
                ativo ? 'bg-[#81090A] border-[#81090A]' : 'border-gray-300',
              ].join(' ')}>
                {ativo && (
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5"
                          strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </span>
              {nome}
            </button>
          )
        })}
      </div>

      <p className="text-xs text-[#6B5B55]/60 mb-4">
        {selecionados.size} ministério{selecionados.size !== 1 ? 's' : ''} selecionado{selecionados.size !== 1 ? 's' : ''}
      </p>

      {erro && <p role="alert" className="text-sm text-red-600 mb-4">{erro}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onAvancar([])}
          className="flex-1 rounded-lg border border-gray-200 px-6 py-3 text-sm
                     font-medium text-gray-400 hover:text-gray-600 transition-colors"
        >
          Pular por agora
        </button>
        <button
          type="button"
          onClick={handleSalvar}
          disabled={salvando}
          className="flex-1 rounded-lg bg-[#81090A] px-6 py-3 text-base font-medium
                     text-white hover:bg-[#6B0808] transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {salvando ? 'Salvando…' : 'Salvar e continuar'}
        </button>
      </div>
    </div>
  )
}
