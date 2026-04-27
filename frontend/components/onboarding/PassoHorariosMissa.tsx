'use client'

import { useState } from 'react'
import { salvarHorarios } from '@/app/(onboarding)/onboarding/actions'

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

type Horario = { dia_semana: number; horario: string }

type Props = {
  onAvancar: () => void
}

export default function PassoHorariosMissa({ onAvancar }: Props) {
  const [horarios, setHorarios] = useState<Horario[]>([])
  const [dia, setDia]           = useState(0)
  const [hora, setHora]         = useState('')
  const [erro, setErro]         = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  function adicionar() {
    if (!hora) return
    const jaExiste = horarios.some(
      (h) => h.dia_semana === dia && h.horario === hora,
    )
    if (jaExiste) return
    setHorarios((prev) => [...prev, { dia_semana: dia, horario: hora }])
    setHora('')
  }

  function remover(index: number) {
    setHorarios((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleSalvar() {
    setSalvando(true)
    setErro(null)
    if (horarios.length > 0) {
      const result = await salvarHorarios(horarios)
      if (result?.error) {
        setErro(result.error)
        setSalvando(false)
        return
      }
    }
    onAvancar()
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-lg">
      <h2 className="text-xl font-semibold text-[#81090A] mb-1">
        Horários de missas regulares
      </h2>
      <p className="text-sm text-[#6B5B55] mb-6">
        Adicione os horários fixos da sua paróquia. Você poderá editar depois.
      </p>

      {/* Adicionador */}
      <div className="flex gap-2 mb-4">
        <select
          value={dia}
          onChange={(e) => setDia(Number(e.target.value))}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm
                     focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
        >
          {DIAS.map((d, i) => (
            <option key={i} value={i}>{d}</option>
          ))}
        </select>

        <input
          type="time"
          value={hora}
          onChange={(e) => setHora(e.target.value)}
          className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm
                     focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
        />

        <button
          type="button"
          onClick={adicionar}
          disabled={!hora}
          className="rounded-lg bg-[#81090A] px-4 py-2 text-sm font-medium text-white
                     hover:bg-[#6B0808] transition-colors disabled:opacity-40"
        >
          + Adicionar
        </button>
      </div>

      {/* Tags de horários adicionados */}
      {horarios.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {horarios
            .slice()
            .sort((a, b) => a.dia_semana - b.dia_semana || a.horario.localeCompare(b.horario))
            .map((h, i) => (
              <span
                key={i}
                className="flex items-center gap-1.5 rounded-full bg-[#FAF7F2] border
                           border-[#C99563]/40 px-3 py-1 text-sm text-[#81090A]"
              >
                {DIAS[h.dia_semana]} {h.horario}
                <button
                  type="button"
                  onClick={() => remover(horarios.indexOf(h))}
                  className="text-[#81090A]/50 hover:text-[#81090A] leading-none"
                >
                  ×
                </button>
              </span>
            ))}
        </div>
      )}

      {erro && <p role="alert" className="text-sm text-red-600 mb-4">{erro}</p>}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onAvancar}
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
