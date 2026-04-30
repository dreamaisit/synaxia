'use client'

import { useState, useActionState, useEffect, useRef } from 'react'
import { criarParoquia, type DadosParoquiaState } from '@/app/(onboarding)/onboarding/actions'

const CODIGOS_PAIS = [
  { code: '+55', flag: '🇧🇷', label: 'Brasil' },
  { code: '+1',  flag: '🇺🇸', label: 'EUA' },
  { code: '+351',flag: '🇵🇹', label: 'Portugal' },
  { code: '+54', flag: '🇦🇷', label: 'Argentina' },
  { code: '+595',flag: '🇵🇾', label: 'Paraguai' },
  { code: '+591',flag: '🇧🇴', label: 'Bolívia' },
  { code: '+598',flag: '🇺🇾', label: 'Uruguai' },
]

function formatarCNPJ(v: string) {
  return v.replace(/\D/g, '')
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')
    .slice(0, 18)
}

function formatarTelefone(v: string) {
  return v.replace(/\D/g, '')
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{4})(\d{4})$/, '$1-$2')
    .slice(0, 14)
}

function formatarWhatsApp(v: string) {
  return v.replace(/\D/g, '')
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{4})$/, '$1-$2')
    .slice(0, 15)
}

type Props = {
  onAvancar: () => void
}

export default function PassoDadosParoquia({ onAvancar }: Props) {
  const submitted  = useRef(false)
  const [state, action, pending] = useActionState<DadosParoquiaState, FormData>(criarParoquia, null)

  const [cnpj,        setCnpj]        = useState('')
  const [telefone,    setTelefone]    = useState('')
  const [codPais,     setCodPais]     = useState('+55')
  const [whatsappNum, setWhatsappNum] = useState('')

  useEffect(() => {
    if (submitted.current && state === null && !pending) onAvancar()
  }, [state, pending, onAvancar])

  const inputCls = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm ' +
    'focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]'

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
          <input id="nome" name="nome" type="text" required
            placeholder="Ex: Paróquia São Francisco de Assis" className={inputCls} />
        </div>

        <div>
          <label htmlFor="cnpj" className="block text-sm font-medium text-[#6B5B55] mb-1">
            CNPJ
          </label>
          <input id="cnpj" name="cnpj" type="text" inputMode="numeric"
            placeholder="00.000.000/0000-00" value={cnpj}
            onChange={(e) => setCnpj(formatarCNPJ(e.target.value))}
            className={inputCls} />
        </div>

        <div>
          <label htmlFor="cidade" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Cidade
          </label>
          <input id="cidade" name="cidade" type="text"
            placeholder="Ex: São Paulo" className={inputCls} />
        </div>

        <div>
          <label htmlFor="diocese" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Diocese
          </label>
          <input id="diocese" name="diocese" type="text"
            placeholder="Ex: Arquidiocese de São Paulo" className={inputCls} />
        </div>

        <div>
          <label htmlFor="telefone" className="block text-sm font-medium text-[#6B5B55] mb-1">
            Telefone
          </label>
          <input id="telefone" name="telefone" type="tel" inputMode="numeric"
            placeholder="(11) 3333-4444" value={telefone}
            onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
            className={inputCls} />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#6B5B55] mb-1">WhatsApp</label>
          <div className="flex gap-2">
            <select
              value={codPais}
              onChange={(e) => setCodPais(e.target.value)}
              className="rounded-lg border border-gray-200 px-2 py-2 text-sm
                         focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
            >
              {CODIGOS_PAIS.map(({ code, flag, label }) => (
                <option key={code} value={code}>{flag} {code} {label}</option>
              ))}
            </select>
            <input
              type="tel" inputMode="numeric"
              placeholder="(11) 99999-9999"
              value={whatsappNum}
              onChange={(e) => setWhatsappNum(formatarWhatsApp(e.target.value))}
              className={`flex-1 ${inputCls}`}
            />
            {/* Valor final concatenado enviado ao backend */}
            <input type="hidden" name="whatsapp"
              value={whatsappNum ? `${codPais}${whatsappNum.replace(/\D/g, '')}` : ''} />
          </div>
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
