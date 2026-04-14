'use client'

import { useState, useTransition } from 'react'
import { confirmarEscala, trocarMembroEscala } from '@/app/(dashboard)/dashboard/ciclos/actions'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type EscalaItem = {
  escala_id:               string | null
  celebracao_id:           string
  data:                    string
  horario:                 string
  leituras_liturgicas:     string | null
  membro_id:               string | null
  nome_membro:             string | null
  status:                  string | null
  justificativa_algoritmo: string
}

type Membro = { id: string; nome: string }

type Props = {
  cicloId:    string
  escala:     EscalaItem[]
  membros:    Membro[]
  publicado:  boolean   // oculta ações de edição após publicação
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function formatarHorario(horario: string) {
  return horario.slice(0, 5)
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pendente:    { label: '⏳ Pendente',    className: 'bg-gray-100 text-gray-600' },
  confirmado:  { label: '✅ Confirmado',  className: 'bg-green-100 text-green-700' },
  pediu_troca: { label: '🔄 Pediu troca', className: 'bg-amber-100 text-amber-800' },
  substituido: { label: '🔁 Substituído', className: 'bg-blue-100 text-blue-700' },
}

// Cor de fundo da linha por status
function rowClass(status: string | null): string {
  if (status === 'pediu_troca') return 'bg-amber-50 border-l-4 border-l-amber-400'
  if (status === null) return 'bg-red-50'
  return 'bg-white'
}

// ── Componente ────────────────────────────────────────────────────────────────

export function EscalaTable({ cicloId, escala, membros, publicado }: Props) {
  const [isPending, startTransition] = useTransition()

  // Rastreia seleção do dropdown por escala_id
  const [selecoes, setSelecoes] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const item of escala) {
      if (item.escala_id && item.membro_id) {
        init[item.escala_id] = item.membro_id
      }
    }
    return init
  })

  function handleConfirmar(escalaId: string) {
    startTransition(() => confirmarEscala(escalaId, cicloId))
  }

  function handleTrocar(escalaId: string) {
    const novoMembro = selecoes[escalaId]
    if (!novoMembro) return
    startTransition(() => trocarMembroEscala(escalaId, novoMembro, cicloId))
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 w-28">Data</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 w-16">Horário</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 w-44">Membro</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-600 w-32">Status</th>
            {!publicado && (
              <th className="px-4 py-3 text-left font-semibold text-gray-600">Ações</th>
            )}
            <th className="px-4 py-3 text-left font-semibold text-gray-600 hidden xl:table-cell">
              Justificativa
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {escala.map((item) => {
            const badge = item.status ? STATUS_BADGE[item.status] : null
            const selecionado = item.escala_id ? selecoes[item.escala_id] : undefined
            const mudou = selecionado && selecionado !== item.membro_id

            return (
              <tr key={item.celebracao_id} className={rowClass(item.status)}>
                {/* Data */}
                <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                  {formatarData(item.data)}
                </td>

                {/* Horário */}
                <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                  {formatarHorario(item.horario)}
                </td>

                {/* Membro */}
                <td className="px-4 py-3">
                  {item.nome_membro ? (
                    <span className="font-medium text-gray-900">{item.nome_membro}</span>
                  ) : (
                    <span className="font-medium text-red-600">Sem cobertura</span>
                  )}
                  {item.leituras_liturgicas && (
                    <p className="mt-0.5 text-xs text-gray-400">{item.leituras_liturgicas}</p>
                  )}
                </td>

                {/* Status badge */}
                <td className="px-4 py-3">
                  {badge ? (
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5
                                     text-xs font-medium ${badge.className}`}>
                      {badge.label}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </td>

                {/* Ações (ocultas após publicação) */}
                {!publicado && (
                  <td className="px-4 py-3">
                    {item.escala_id ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Confirmar (só pendente) */}
                        {item.status === 'pendente' && (
                          <button
                            onClick={() => handleConfirmar(item.escala_id!)}
                            disabled={isPending}
                            className="rounded px-2.5 py-1 text-xs font-semibold
                                       bg-green-600 text-white hover:bg-green-500
                                       disabled:opacity-50"
                          >
                            Confirmar
                          </button>
                        )}

                        {/* Dropdown + Trocar */}
                        <select
                          value={selecionado ?? item.membro_id ?? ''}
                          onChange={(e) =>
                            setSelecoes((prev) => ({
                              ...prev,
                              [item.escala_id!]: e.target.value,
                            }))
                          }
                          className="rounded border border-gray-300 px-2 py-1 text-xs
                                     text-gray-700 focus:outline-none focus:ring-1
                                     focus:ring-blue-500"
                        >
                          {membros.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.nome}
                            </option>
                          ))}
                        </select>

                        {mudou && (
                          <button
                            onClick={() => handleTrocar(item.escala_id!)}
                            disabled={isPending}
                            className="rounded px-2.5 py-1 text-xs font-semibold
                                       bg-blue-600 text-white hover:bg-blue-500
                                       disabled:opacity-50"
                          >
                            Trocar
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                )}

                {/* Justificativa (só em telas largas) */}
                <td className="px-4 py-3 text-gray-400 text-xs hidden xl:table-cell max-w-xs truncate">
                  {item.justificativa_algoritmo}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
