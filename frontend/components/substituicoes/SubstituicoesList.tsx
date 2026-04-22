'use client'

import { useState, useTransition } from 'react'
import { proporSubstituto } from '@/app/(dashboard)/dashboard/substituicoes/actions'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type Sub = {
  id:                  string
  status:              string
  substituto_sugerido: string | null
  substituto_nome:     string | null
  created_at:          string
}

export type EscalaComSub = {
  id:           string
  status:       string
  membros:      { id: string; nome: string } | null
  ministerios:  { nome: string } | null
  celebracoes:  { data: string; horario: string; tipo_missa: string | null } | null
  substituicoes: Sub[]
}

export type Candidato = {
  id:            string
  nome:          string
  ultima_escala: string | null
}

type Item = {
  escala:     EscalaComSub
  candidatos: Candidato[]
}

type Props = { itens: Item[] }

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatarDataHora(data: string, horario: string): string {
  const [ano, mes, dia] = data.split('-')
  const hora = horario.slice(0, 5)
  return `${dia}/${mes}/${ano} às ${hora}`
}

function diasDesde(isoString: string): number {
  const diff = Date.now() - new Date(isoString).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

function statusInfo(subs: Sub[]): { label: string; cor: string } {
  const latest = subs[0]
  if (!latest) {
    return { label: 'Aguardando ação do coordenador', cor: 'bg-gray-100 text-gray-600' }
  }
  if (latest.status === 'pendente' && !latest.substituto_sugerido) {
    return { label: 'Aguardando coordenador propor candidato', cor: 'bg-amber-100 text-amber-800' }
  }
  if (latest.status === 'pendente' && latest.substituto_sugerido) {
    return {
      label: `Aguardando resposta de ${latest.substituto_nome ?? 'candidato'}`,
      cor: 'bg-blue-100 text-blue-800',
    }
  }
  if (latest.status === 'recusado') {
    return {
      label: `${latest.substituto_nome ?? 'Candidato'} recusou — proponha outro`,
      cor: 'bg-red-100 text-red-700',
    }
  }
  return { label: latest.status, cor: 'bg-gray-100 text-gray-600' }
}

// ── Componente ────────────────────────────────────────────────────────────────

export function SubstituicoesList({ itens }: Props) {
  const [isPending, startTransition] = useTransition()

  // Rastreia candidato selecionado por escala_id
  const [selecoes, setSelecoes] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    for (const { escala, candidatos } of itens) {
      if (candidatos.length > 0) init[escala.id] = candidatos[0].id
    }
    return init
  })

  function handlePropor(escalaId: string) {
    const substitutoId = selecoes[escalaId]
    if (!substitutoId) return
    startTransition(() => proporSubstituto(escalaId, substitutoId))
  }

  if (itens.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white px-6 py-12 text-center">
        <p className="text-sm text-gray-500">Nenhum pedido de troca pendente. 🙏</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {itens.map(({ escala, candidatos }) => {
        const cel      = escala.celebracoes
        const dataHora = cel ? formatarDataHora(cel.data, cel.horario) : '—'
        const subInfo  = statusInfo(escala.substituicoes)
        const latestSub = escala.substituicoes[0]
        const urgente  = latestSub ? diasDesde(latestSub.created_at) >= 3 : false
        const selecionado = selecoes[escala.id] ?? ''

        return (
          <div
            key={escala.id}
            className={[
              'rounded-lg border bg-white p-5 space-y-4',
              urgente ? 'border-red-300' : 'border-gray-200',
            ].join(' ')}
          >
            {/* Cabeçalho do card */}
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900">
                    {escala.membros?.nome ?? '—'}
                  </span>
                  <span className="text-gray-400 text-sm">em</span>
                  <span className="text-gray-700 text-sm font-medium">
                    {escala.ministerios?.nome ?? '—'}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-gray-500">
                  {dataHora}
                  {cel?.tipo_missa && (
                    <span className="text-gray-400"> — {cel.tipo_missa}</span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {urgente && (
                  <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5
                                   text-xs font-semibold text-red-700">
                    Urgente
                  </span>
                )}
                <span className={[
                  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                  subInfo.cor,
                ].join(' ')}>
                  {subInfo.label}
                </span>
              </div>
            </div>

            {/* Seleção de candidato */}
            <div className="border-t border-gray-100 pt-4">
              {candidatos.length === 0 ? (
                <p className="text-sm text-gray-400">
                  Nenhum candidato disponível no momento.
                </p>
              ) : (
                <div className="flex items-center gap-3 flex-wrap">
                  <label className="text-sm text-gray-600 font-medium whitespace-nowrap">
                    Propor substituto:
                  </label>
                  <select
                    value={selecionado}
                    onChange={(e) =>
                      setSelecoes((prev) => ({ ...prev, [escala.id]: e.target.value }))
                    }
                    disabled={isPending}
                    className="flex-1 min-w-[200px] rounded border border-gray-300 px-3 py-1.5
                               text-sm text-gray-700 focus:outline-none focus:ring-2
                               focus:ring-blue-500 disabled:opacity-50"
                  >
                    {candidatos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                        {c.ultima_escala
                          ? ` — último serviço: ${c.ultima_escala.slice(0, 10).split('-').reverse().join('/')}`
                          : ' — nunca serviu'}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => handlePropor(escala.id)}
                    disabled={isPending || !selecionado}
                    className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white
                               shadow-sm hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap"
                  >
                    {isPending ? 'Enviando…' : 'Enviar via WhatsApp'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
