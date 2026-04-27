'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { concluirOnboarding, marcarOnboardingCompleto } from '@/app/(onboarding)/onboarding/actions'

type Props = {
  tipo: 'paroaco' | 'coordenador'
  totalMisterios: number
  totalConvites: number
}

export default function PassoConcluido({ tipo, totalMisterios, totalConvites }: Props) {
  const router = useRouter()
  const [salvando, setSalvando] = useState(false)

  async function handleConcluir() {
    setSalvando(true)
    await concluirOnboarding()
  }

  async function handleCriarAgora() {
    setSalvando(true)
    await marcarOnboardingCompleto()
    router.push('/dashboard/programacao')
  }

  async function handleFazerDepois() {
    setSalvando(true)
    await marcarOnboardingCompleto()
    router.push('/dashboard')
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-lg text-center">
      <div className="w-16 h-16 rounded-full bg-[#81090A]/10 flex items-center justify-center mx-auto mb-4">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
             stroke="#81090A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
          <path d="M22 4L12 14.01l-3-3"/>
        </svg>
      </div>

      <h2 className="text-2xl font-semibold text-[#81090A] mb-2">
        Tudo pronto!
      </h2>
      <p className="text-[#6B5B55] text-sm mb-6">
        {tipo === 'paroaco'
          ? 'Sua paróquia está configurada e pronta para começar.'
          : 'Sua conta está ativa. Você já pode acessar o painel.'}
      </p>

      {tipo === 'paroaco' && (
        <div className="flex justify-center gap-6 mb-8">
          <div className="text-center">
            <p className="text-2xl font-semibold text-[#81090A]">{totalMisterios}</p>
            <p className="text-xs text-[#6B5B55]">
              ministério{totalMisterios !== 1 ? 's' : ''} ativo{totalMisterios !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="w-px bg-gray-100" />
          <div className="text-center">
            <p className="text-2xl font-semibold text-[#81090A]">{totalConvites}</p>
            <p className="text-xs text-[#6B5B55]">
              coordenador{totalConvites !== 1 ? 'es' : ''} convidado{totalConvites !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      )}

      {tipo === 'coordenador' && (
        <button
          type="button"
          onClick={handleConcluir}
          disabled={salvando}
          className="w-full rounded-lg bg-[#81090A] px-6 py-3 text-base font-medium
                     text-white hover:bg-[#6B0808] transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {salvando ? 'Abrindo painel…' : 'Ir para o painel'}
        </button>
      )}

      {tipo === 'paroaco' && (
        <div className="mt-2 p-4 bg-[#FAF7F2] rounded-xl border border-[#C99563]/30 text-left">
          <p className="text-sm font-medium text-[#81090A] mb-1">
            Deseja criar a Programação Litúrgica agora?
          </p>
          <p className="text-xs text-[#6B5B55] mb-3">
            O documento mensal com todas as celebrações,
            leituras e orientações para sua equipe.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCriarAgora}
              disabled={salvando}
              className="flex-1 rounded-lg bg-[#81090A] px-4 py-2
                         text-sm font-medium text-white
                         hover:bg-[#6B0808] transition-colors
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Criar agora
            </button>
            <button
              type="button"
              onClick={handleFazerDepois}
              disabled={salvando}
              className="flex-1 rounded-lg border border-gray-200
                         px-4 py-2 text-sm text-gray-400
                         hover:text-gray-600 transition-colors
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Fazer depois
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
