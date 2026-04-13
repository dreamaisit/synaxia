'use client'

import { useActionState, useState } from 'react'
import type { ExcecaoState } from '@/app/(dashboard)/dashboard/membros/excecoes-actions'

type Excecao = {
  id: string
  tipo: string
  dia_semana: number | null
  dia_mes: number | null
  descricao: string | null
  created_at: string
}

type Props = {
  membroId: string
  excecoes: Excecao[]
  criarExcecaoAction: (prev: ExcecaoState, formData: FormData) => Promise<ExcecaoState>
  removerExcecaoAction: (excecaoId: string, membroId: string) => Promise<ExcecaoState>
}

const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const TIPO_LABEL: Record<string, string> = {
  dia_semana:            'Dia da semana fixo',
  dia_mes:               'Dia do mês fixo',
  ultimo_dia_semana_mes: 'Último dia da semana no mês',
}

function descricaoExcecao(exc: Excecao): string {
  if ((exc.tipo === 'dia_semana' || exc.tipo === 'ultimo_dia_semana_mes') && exc.dia_semana !== null) {
    const prefixo = exc.tipo === 'ultimo_dia_semana_mes' ? 'Última' : 'Todo(a)'
    return `${prefixo} ${DIAS_SEMANA[exc.dia_semana]}`
  }
  if (exc.tipo === 'dia_mes' && exc.dia_mes !== null) {
    return `Todo dia ${exc.dia_mes} do mês`
  }
  return exc.descricao ?? '—'
}

export default function ExcecoesRecorrentes({
  membroId,
  excecoes,
  criarExcecaoAction,
  removerExcecaoAction,
}: Props) {
  const [state, formAction, pending] = useActionState<ExcecaoState, FormData>(
    criarExcecaoAction,
    null,
  )
  const [tipo, setTipo] = useState<string>('dia_semana')
  const [removendo, setRemovendo] = useState<string | null>(null)

  async function handleRemover(excecaoId: string) {
    setRemovendo(excecaoId)
    await removerExcecaoAction(excecaoId, membroId)
    setRemovendo(null)
  }

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-gray-700">Exceções recorrentes</h2>
      <p className="text-xs text-gray-400">
        Indisponibilidades fixas do membro (ex: toda terça-feira, todo dia 15).
      </p>

      {/* Lista */}
      {excecoes.length === 0 ? (
        <p className="text-sm text-gray-400">Nenhuma exceção cadastrada.</p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-md border border-gray-200">
          {excecoes.map((exc) => (
            <li key={exc.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <span className="text-sm font-medium text-gray-800">
                  {descricaoExcecao(exc)}
                </span>
                <span className="ml-2 text-xs text-gray-400">
                  ({TIPO_LABEL[exc.tipo] ?? exc.tipo})
                </span>
                {exc.descricao && exc.tipo !== 'periodo' && (
                  <p className="text-xs text-gray-500 mt-0.5">{exc.descricao}</p>
                )}
              </div>
              <button
                type="button"
                disabled={removendo === exc.id}
                onClick={() => handleRemover(exc.id)}
                className="text-sm text-red-600 hover:underline disabled:opacity-50
                           disabled:cursor-not-allowed ml-4 shrink-0"
              >
                {removendo === exc.id ? 'Removendo…' : 'Remover'}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Formulário de adição */}
      <form action={formAction} className="space-y-3 pt-2 border-t border-gray-100">
        <p className="text-xs font-medium text-gray-600 pt-2">Adicionar exceção</p>

        {/* Tipo */}
        <div>
          <label htmlFor="tipo" className="block text-xs text-gray-600 mb-1">
            Tipo
          </label>
          <select
            id="tipo"
            name="tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            className="block w-full max-w-xs rounded-md border border-gray-300 px-3 py-2
                       text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="dia_semana">Dia da semana fixo</option>
            <option value="dia_mes">Dia do mês fixo</option>
            <option value="ultimo_dia_semana_mes">Último dia da semana no mês</option>
          </select>
        </div>

        {/* Dia da semana */}
        {(tipo === 'dia_semana' || tipo === 'ultimo_dia_semana_mes') && (
          <div>
            <label htmlFor="dia_semana" className="block text-xs text-gray-600 mb-1">
              Dia da semana
            </label>
            <select
              id="dia_semana"
              name="dia_semana"
              className="block w-full max-w-xs rounded-md border border-gray-300 px-3 py-2
                         text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {DIAS_SEMANA.map((dia, i) => (
                <option key={i} value={i}>
                  {dia}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Dia do mês */}
        {tipo === 'dia_mes' && (
          <div>
            <label htmlFor="dia_mes" className="block text-xs text-gray-600 mb-1">
              Dia do mês (1–31)
            </label>
            <input
              id="dia_mes"
              name="dia_mes"
              type="number"
              min={1}
              max={31}
              required
              className="block w-24 rounded-md border border-gray-300 px-3 py-2
                         text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        )}

        {/* Descrição */}
        <div>
          <label htmlFor="descricao" className="block text-xs text-gray-600 mb-1">
            Descrição{tipo !== 'periodo' ? ' (opcional)' : ''}
          </label>
          <input
            id="descricao"
            name="descricao"
            type="text"
            required={tipo === 'periodo'}
            maxLength={200}
            placeholder={
              tipo === 'periodo'
                ? 'Ex: Férias em janeiro'
                : 'Ex: Trabalha neste dia'
            }
            className="block w-full max-w-sm rounded-md border border-gray-300 px-3 py-2
                       text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {/* Erro */}
        {state && 'error' in state && (
          <p role="alert" className="text-sm text-red-600">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-gray-800 px-4 py-2 text-sm font-semibold text-white
                     shadow-sm hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? 'Adicionando…' : 'Adicionar exceção'}
        </button>
      </form>
    </div>
  )
}
