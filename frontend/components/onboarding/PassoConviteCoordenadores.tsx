'use client'

import { useState } from 'react'
import { convidarCoordenadores } from '@/app/(onboarding)/onboarding/actions'

type Convite = {
  nome: string
  email: string
  whatsapp: string
  ministerio: string
}

const CONVITE_VAZIO: Convite = { nome: '', email: '', whatsapp: '', ministerio: '' }

type Props = {
  onAvancar: (count: number) => void
  ministeriosAtivos: string[]
}

export default function PassoConviteCoordenadores({ onAvancar, ministeriosAtivos }: Props) {
  const [convites, setConvites] = useState<Convite[]>([{ ...CONVITE_VAZIO }])
  const [erro, setErro]         = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  function atualizar(index: number, campo: keyof Convite, valor: string) {
    setConvites((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [campo]: valor } : c)),
    )
  }

  function adicionarLinha() {
    setConvites((prev) => [...prev, { ...CONVITE_VAZIO }])
  }

  function removerLinha(index: number) {
    setConvites((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleEnviar() {
    setSalvando(true)
    setErro(null)
    const preenchidos = convites.filter((c) => c.nome.trim() && c.email.trim())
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

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-2xl">
      <h2 className="text-xl font-semibold text-[#81090A] mb-1">
        Convidar coordenadores
      </h2>
      <p className="text-sm text-[#6B5B55] mb-6">
        Informe os dados dos coordenadores de cada ministério.
        O sistema enviará o convite automaticamente via WhatsApp.
      </p>

      <div className="space-y-3 mb-4">
        {convites.map((convite, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-start">
            <div>
              {i === 0 && <label className="block text-xs text-gray-400 mb-1">Nome</label>}
              <input
                type="text"
                placeholder="Nome"
                value={convite.nome}
                onChange={(e) => atualizar(i, 'nome', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                           focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
              />
            </div>
            <div>
              {i === 0 && <label className="block text-xs text-gray-400 mb-1">E-mail</label>}
              <input
                type="email"
                placeholder="email@exemplo.com"
                value={convite.email}
                onChange={(e) => atualizar(i, 'email', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                           focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
              />
            </div>
            <div>
              {i === 0 && <label className="block text-xs text-gray-400 mb-1">WhatsApp</label>}
              <input
                type="tel"
                placeholder="5511999999999"
                value={convite.whatsapp}
                onChange={(e) => atualizar(i, 'whatsapp', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                           focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
              />
            </div>
            <div>
              {i === 0 && <label className="block text-xs text-gray-400 mb-1">Ministério</label>}
              <select
                value={convite.ministerio}
                onChange={(e) => atualizar(i, 'ministerio', e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm
                           focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
              >
                <option value="">Selecionar…</option>
                {ministeriosAtivos.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              {i === 0 && <div className="h-5 mb-1" />}
              {convites.length > 1 && (
                <button
                  type="button"
                  onClick={() => removerLinha(i)}
                  className="rounded-lg border border-gray-200 px-2 py-2 text-gray-300
                             hover:text-red-400 hover:border-red-200 transition-colors"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={adicionarLinha}
        className="text-sm text-[#81090A] hover:text-[#6B0808] transition-colors mb-6"
      >
        + Adicionar outro coordenador
      </button>

      {erro && <p role="alert" className="text-sm text-red-600 mb-4">{erro}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onAvancar(0)}
          className="flex-1 rounded-lg border border-gray-200 px-6 py-3 text-sm
                     font-medium text-gray-400 hover:text-gray-600 transition-colors"
        >
          Pular por agora
        </button>
        <button
          type="button"
          onClick={handleEnviar}
          disabled={salvando}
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
