'use client'

import { useState, useActionState, useEffect, useRef } from 'react'
import Image from 'next/image'
import BarraProgresso from '@/components/onboarding/BarraProgresso'
import PassoBemVindo from '@/components/onboarding/PassoBemVindo'
import PassoDadosParoquia from '@/components/onboarding/PassoDadosParoquia'
import PassoHorariosMissa from '@/components/onboarding/PassoHorariosMissa'
import PassoMisterios from '@/components/onboarding/PassoMisterios'
import PassoConviteCoordenadores from '@/components/onboarding/PassoConviteCoordenadores'
import PassoConcluido from '@/components/onboarding/PassoConcluido'
import { trocarSenha, type TrocaSenhaState } from './actions'

function PassoTrocaSenha({ onAvancar }: { onAvancar: () => void }) {
  const submitted = useRef(false)
  const [state, action, pending] = useActionState<TrocaSenhaState, FormData>(
    trocarSenha, null,
  )

  useEffect(() => {
    if (submitted.current && state === null && !pending) onAvancar()
  }, [state, pending, onAvancar])

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-lg">
      <h2 className="text-xl font-semibold text-[#81090A] mb-1">Defina sua senha</h2>
      <p className="text-sm text-[#6B5B55] mb-6">
        Crie uma senha segura para acessar o Synaxia.
      </p>
      <form action={(fd) => { submitted.current = true; action(fd) }} className="space-y-4">
        <div>
          <label htmlFor="senha" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Nova senha <span className="text-[#81090A]">*</span>
          </label>
          <input id="senha" name="senha" type="password" required minLength={8}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                       focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
          />
        </div>
        <div>
          <label htmlFor="confirma" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Confirmar senha <span className="text-[#81090A]">*</span>
          </label>
          <input id="confirma" name="confirma" type="password" required minLength={8}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                       focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
          />
        </div>
        {state?.error && (
          <p role="alert" className="text-sm text-red-600">{state.error}</p>
        )}
        <button type="submit" disabled={pending}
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

type Props = {
  tipo: 'paroaco' | 'coordenador'
  nomeUsuario: string
}

export default function WizardOrchestrator({ tipo, nomeUsuario }: Props) {
  const [passo, setPasso]                         = useState(1)
  const [ministeriosAtivos, setMinisteriosAtivos] = useState<string[]>([])
  const [totalConvites, setTotalConvites]         = useState(0)

  const avancar = () => setPasso((p) => p + 1)

  function renderPasso() {
    if (tipo === 'coordenador') {
      switch (passo) {
        case 1: return <PassoBemVindo tipo="coordenador" nomeUsuario={nomeUsuario} onAvancar={avancar} />
        case 2: return <PassoTrocaSenha onAvancar={avancar} />
        case 3: return <PassoConcluido tipo="coordenador" totalMisterios={0} totalConvites={0} />
        default: return null
      }
    }

    switch (passo) {
      case 1: return <PassoBemVindo tipo="paroaco" nomeUsuario="Padre" onAvancar={avancar} />
      case 2: return <PassoDadosParoquia onAvancar={avancar} />
      case 3: return <PassoHorariosMissa onAvancar={avancar} />
      case 4: return (
        <PassoMisterios
          onAvancar={(selecionados) => {
            setMinisteriosAtivos(selecionados)
            avancar()
          }}
        />
      )
      case 5: return (
        <PassoConviteCoordenadores
          ministeriosAtivos={ministeriosAtivos}
          onAvancar={(count) => {
            setTotalConvites(count)
            avancar()
          }}
        />
      )
      case 6: return (
        <PassoConcluido
          tipo="paroaco"
          totalMisterios={ministeriosAtivos.length}
          totalConvites={totalConvites}
        />
      )
      default: return null
    }
  }

  return (
    <div className="w-full flex flex-col items-center">
      <Image
        src="/logo-vertical.png"
        alt="Synaxia"
        width={120}
        height={130}
        priority
        className="mb-8"
      />
      <BarraProgresso passoAtual={passo} tipo={tipo} />
      {renderPasso()}
    </div>
  )
}
