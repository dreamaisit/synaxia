'use client'

import { useState } from 'react'
import { convidarCoordenadores } from '@/app/(onboarding)/onboarding/actions'

const CODIGOS_PAIS = [
  { code: '+55',  flag: '🇧🇷', label: 'Brasil' },
  { code: '+1',   flag: '🇺🇸', label: 'EUA' },
  { code: '+351', flag: '🇵🇹', label: 'Portugal' },
  { code: '+54',  flag: '🇦🇷', label: 'Argentina' },
  { code: '+595', flag: '🇵🇾', label: 'Paraguai' },
  { code: '+591', flag: '🇧🇴', label: 'Bolívia' },
  { code: '+598', flag: '🇺🇾', label: 'Uruguai' },
]

function formatarWhatsApp(v: string) {
  return v.replace(/\D/g, '')
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{4})$/, '$1-$2')
    .slice(0, 15)
}

type ConviteRow = {
  nome:       string
  codPais:    string
  numeroWpp:  string
  ministerio: string
}

const VAZIO: ConviteRow = { nome: '', codPais: '+55', numeroWpp: '', ministerio: '' }

type Props = {
  onAvancar: (count: number) => void
  ministeriosAtivos: string[]
}

export default function PassoConviteCoordenadores({ onAvancar, ministeriosAtivos }: Props) {
  const [convites, setConvites] = useState<ConviteRow[]>([{ ...VAZIO }])
  const [erro, setErro]         = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  function atualizar<K extends keyof ConviteRow>(index: number, campo: K, valor: ConviteRow[K]) {
    setConvites((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [campo]: valor } : c)),
    )
  }

  function atualizarNumero(index: number, valor: string) {
    setConvites((prev) =>
      prev.map((c, i) => (i === index ? { ...c, numeroWpp: formatarWhatsApp(valor) } : c)),
    )
  }

  function adicionarLinha() {
    setConvites((prev) => [...prev, { ...VAZIO }])
  }

  function removerLinha(index: number) {
    setConvites((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleEnviar() {
    setSalvando(true)
    setErro(null)

    const preenchidos = convites
      .filter((c) => c.nome.trim() && c.numeroWpp.trim())
      .map((c) => ({
        nome:       c.nome,
        email:      '',
        whatsapp:   `${c.codPais}${c.numeroWpp.replace(/\D/g, '')}`,
        ministerio: c.ministerio,
      }))

    if (preenchidos.length > 0) {
      const result = await convidarCoordenadores(preenchidos)
      if (result?.error) {
        setErro(result.error)
        setSalvando(false)
        return
      }
    }
    onAvancar(preenchidos.length)
  }

  const inputCls = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm ' +
    'focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]'

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-2xl">
      <h2 className="text-xl font-semibold text-[#81090A] mb-1">Convidar coordenadores</h2>
      <p className="text-sm text-[#6B5B55] mb-6">
        Informe os dados dos coordenadores de cada ministério.
        O sistema enviará o convite automaticamente via WhatsApp.
      </p>

      <div className="space-y-3 mb-4">
        {convites.map((convite, i) => (
          <div key={i} className="grid grid-cols-[1fr_1.4fr_1fr_auto] gap-2 items-start">
            {/* Nome */}
            <div>
              {i === 0 && <label className="block text-xs text-gray-400 mb-1">Nome</label>}
              <input type="text" placeholder="Nome"
                value={convite.nome}
                onChange={(e) => atualizar(i, 'nome', e.target.value)}
                className={inputCls}
              />
            </div>

            {/* WhatsApp com select de país */}
            <div>
              {i === 0 && <label className="block text-xs text-gray-400 mb-1">WhatsApp</label>}
              <div className="flex gap-1">
                <select
                  value={convite.codPais}
                  onChange={(e) => atualizar(i, 'codPais', e.target.value)}
                  className="rounded-lg border border-gray-200 px-1.5 py-2 text-sm
                             focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
                >
                  {CODIGOS_PAIS.map(({ code, flag }) => (
                    <option key={code} value={code}>{flag} {code}</option>
                  ))}
                </select>
                <input type="tel" inputMode="numeric"
                  placeholder="(11) 99999-9999"
                  value={convite.numeroWpp}
                  onChange={(e) => atualizarNumero(i, e.target.value)}
                  className={`flex-1 ${inputCls}`}
                />
              </div>
            </div>

            {/* Ministério */}
            <div>
              {i === 0 && <label className="block text-xs text-gray-400 mb-1">Ministério</label>}
              <select
                value={convite.ministerio}
                onChange={(e) => atualizar(i, 'ministerio', e.target.value)}
                className={inputCls}
              >
                <option value="">Selecionar…</option>
                {ministeriosAtivos.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Remover */}
            <div>
              {i === 0 && <div className="h-5 mb-1" />}
              {convites.length > 1 && (
                <button type="button" onClick={() => removerLinha(i)}
                  className="rounded-lg border border-gray-200 px-2 py-2 text-gray-300
                             hover:text-red-400 hover:border-red-200 transition-colors"
                >×</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <button type="button" onClick={adicionarLinha}
        className="text-sm text-[#81090A] hover:text-[#6B0808] transition-colors mb-6"
      >
        + Adicionar outro coordenador
      </button>

      {erro && <p role="alert" className="text-sm text-red-600 mb-4">{erro}</p>}

      <div className="flex gap-3">
        <button type="button" onClick={() => onAvancar(0)}
          className="flex-1 rounded-lg border border-gray-200 px-6 py-3 text-sm
                     font-medium text-gray-400 hover:text-gray-600 transition-colors"
        >
          Pular por agora
        </button>
        <button type="button" onClick={handleEnviar} disabled={salvando}
          className="flex-1 rounded-lg bg-[#81090A] px-6 py-3 text-base font-medium
                     text-white hover:bg-[#6B0808] transition-colors
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {salvando ? 'Enviando…' : 'Enviar convites'}
        </button>
      </div>
    </div>
  )
}
