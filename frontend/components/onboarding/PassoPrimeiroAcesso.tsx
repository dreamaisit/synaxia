'use client'

import { useState, useActionState, useEffect, useRef } from 'react'
import { salvarPrimeiroAcesso, type PrimeiroAcessoState } from '@/app/(onboarding)/onboarding/actions'

const CODIGOS_PAIS = [
  { code: '+55',  flag: '🇧🇷' },
  { code: '+1',   flag: '🇺🇸' },
  { code: '+351', flag: '🇵🇹' },
  { code: '+54',  flag: '🇦🇷' },
  { code: '+595', flag: '🇵🇾' },
  { code: '+591', flag: '🇧🇴' },
  { code: '+598', flag: '🇺🇾' },
]

function formatarWhatsApp(v: string) {
  return v.replace(/\D/g, '')
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{4})$/, '$1-$2')
    .slice(0, 15)
}

type Props = {
  onAvancar: () => void
  usernameInicial?: string
}

export default function PassoPrimeiroAcesso({ onAvancar, usernameInicial }: Props) {
  const submitted = useRef(false)
  const [state, action, pending] = useActionState<PrimeiroAcessoState, FormData>(
    salvarPrimeiroAcesso, null,
  )

  const [codPais,  setCodPais]  = useState('+55')
  const [numero,   setNumero]   = useState(
    usernameInicial ? formatarWhatsApp(usernameInicial) : '',
  )

  useEffect(() => {
    if (submitted.current && state === null && !pending) onAvancar()
  }, [state, pending, onAvancar])

  const inputCls = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm ' +
    'focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]'

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-lg">
      <h2 className="text-xl font-semibold text-[#81090A] mb-1">Primeiro acesso</h2>
      <p className="text-sm text-[#6B5B55] mb-6">
        Confirme seu WhatsApp e crie uma senha para acessar o Synaxia.
      </p>

      <form action={(fd) => { submitted.current = true; action(fd) }} className="space-y-4">
        {/* WhatsApp */}
        <div>
          <label className="block text-sm font-medium text-[#6B5B55] mb-1">
            WhatsApp <span className="text-[#81090A]">*</span>
          </label>
          <div className="flex gap-2">
            <select
              value={codPais}
              onChange={(e) => setCodPais(e.target.value)}
              className="rounded-lg border border-gray-200 px-2 py-2 text-sm
                         focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
            >
              {CODIGOS_PAIS.map(({ code, flag }) => (
                <option key={code} value={code}>{flag} {code}</option>
              ))}
            </select>
            <input
              type="tel" inputMode="numeric" required
              placeholder="(11) 99999-9999"
              value={numero}
              onChange={(e) => setNumero(formatarWhatsApp(e.target.value))}
              className={`flex-1 ${inputCls}`}
            />
          </div>
          <input type="hidden" name="username"
            value={`${codPais}${numero.replace(/\D/g, '')}`} />
        </div>

        {/* Nova senha */}
        <div>
          <label htmlFor="senha" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Nova senha <span className="text-[#81090A]">*</span>
          </label>
          <input id="senha" name="senha" type="password" required minLength={8}
            className={inputCls} />
        </div>

        {/* Confirmar senha */}
        <div>
          <label htmlFor="confirma" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Confirmar senha <span className="text-[#81090A]">*</span>
          </label>
          <input id="confirma" name="confirma" type="password" required minLength={8}
            className={inputCls} />
        </div>

        {state?.error && (
          <p role="alert" className="text-sm text-red-600">{state.error}</p>
        )}

        <button type="submit" disabled={pending}
          className="w-full rounded-lg bg-[#81090A] px-6 py-3 text-base font-medium
                     text-white hover:bg-[#6B0808] transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? 'Salvando…' : 'Confirmar e continuar'}
        </button>
      </form>
    </div>
  )
}
