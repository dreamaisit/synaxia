'use client'

import { useActionState, useState } from 'react'
import type { CicloState } from '@/app/(dashboard)/dashboard/ciclos/actions'

type Ministerio = { id: string; nome: string; tipo: string }

type Celebracao = {
  data: string
  horario: string
  tipo_missa: string
}

type Props = {
  action: (prev: CicloState, formData: FormData) => Promise<CicloState>
  ministerios: Ministerio[]
}

const inputClass =
  'block w-full rounded-md border border-bege px-3 py-2 text-sm shadow-sm ' +
  'focus:border-vinho focus:outline-none focus:ring-1 focus:ring-vinho'

const labelClass = 'block text-sm font-medium text-cinza-quente'

export default function FormCiclo({ action, ministerios }: Props) {
  const [state, formAction, pending] = useActionState<CicloState, FormData>(action, null)

  const [celebracoes, setCelebracoes] = useState<Celebracao[]>([
    { data: '', horario: '', tipo_missa: '' },
  ])

  function addCelebracao() {
    setCelebracoes((prev) => [...prev, { data: '', horario: '', tipo_missa: '' }])
  }

  function removeCelebracao(index: number) {
    setCelebracoes((prev) => prev.filter((_, i) => i !== index))
  }

  function updateCelebracao(index: number, field: keyof Celebracao, value: string) {
    setCelebracoes((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)),
    )
  }

  return (
    <form action={formAction} className="space-y-6 max-w-2xl">
      {/* Campo oculto com contagem de celebrações */}
      <input type="hidden" name="celebracao_count" value={celebracoes.length} />

      {/* Ministério */}
      <div>
        <label htmlFor="ministerio_id" className={labelClass}>
          Ministério <span className="text-red-500">*</span>
        </label>
        {ministerios.length === 0 ? (
          <p className="mt-1 text-sm text-red-600">
            Nenhum ministério ativo. Crie um ministério antes de criar um ciclo.
          </p>
        ) : (
          <select
            id="ministerio_id"
            name="ministerio_id"
            required
            className={`mt-1 ${inputClass}`}
          >
            <option value="">Selecione...</option>
            {ministerios.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Nome do ciclo */}
      <div>
        <label htmlFor="nome" className={labelClass}>
          Nome do ciclo <span className="text-red-500">*</span>
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          required
          maxLength={100}
          placeholder="Ex: Ciclo Maio 2026"
          className={`mt-1 ${inputClass}`}
        />
      </div>

      {/* Datas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="data_inicio" className={labelClass}>
            Data início <span className="text-red-500">*</span>
          </label>
          <input
            id="data_inicio"
            name="data_inicio"
            type="date"
            required
            className={`mt-1 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="data_fim" className={labelClass}>
            Data fim <span className="text-red-500">*</span>
          </label>
          <input
            id="data_fim"
            name="data_fim"
            type="date"
            required
            className={`mt-1 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="deadline_disponibilidade" className={labelClass}>
            Deadline resposta <span className="text-red-500">*</span>
          </label>
          <input
            id="deadline_disponibilidade"
            name="deadline_disponibilidade"
            type="date"
            required
            className={`mt-1 ${inputClass}`}
          />
          <p className="mt-1 text-xs text-gray-400">Até quando os membros devem responder.</p>
        </div>
      </div>

      {/* Celebrações */}
      <fieldset>
        <legend className={`${labelClass} mb-3 text-vinho`}>
          Celebrações <span className="text-red-500">*</span>
        </legend>

        <div className="space-y-3">
          {celebracoes.map((cel, i) => (
            <div
              key={i}
              className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3"
            >
              <div className="flex-1 min-w-[130px]">
                <label className="block text-xs text-cinza-quente mb-1">
                  Data <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  name={`celebracao_data_${i}`}
                  value={cel.data}
                  onChange={(e) => updateCelebracao(i, 'data', e.target.value)}
                  required
                  className={inputClass}
                />
              </div>

              <div className="w-28">
                <label className="block text-xs text-cinza-quente mb-1">
                  Horário <span className="text-red-500">*</span>
                </label>
                <input
                  type="time"
                  name={`celebracao_horario_${i}`}
                  value={cel.horario}
                  onChange={(e) => updateCelebracao(i, 'horario', e.target.value)}
                  required
                  className={inputClass}
                />
              </div>

              <div className="flex-1 min-w-[160px]">
                <label className="block text-xs text-cinza-quente mb-1">
                  Tipo / descrição <span className="text-gray-400">(opcional)</span>
                </label>
                <input
                  type="text"
                  name={`celebracao_tipo_missa_${i}`}
                  value={cel.tipo_missa}
                  onChange={(e) => updateCelebracao(i, 'tipo_missa', e.target.value)}
                  maxLength={100}
                  placeholder="Ex: Missa das 18h"
                  className={inputClass}
                />
              </div>

              {celebracoes.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeCelebracao(i)}
                  className="shrink-0 text-sm text-red-600 hover:underline pb-2"
                  aria-label="Remover celebração"
                >
                  Remover
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addCelebracao}
          className="mt-3 text-sm text-vinho hover:underline"
        >
          + Adicionar celebração
        </button>
      </fieldset>

      {/* Erro */}
      {state && 'error' in state && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}

      {/* Ações */}
      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={pending || ministerios.length === 0}
          className="rounded-md bg-vinho px-4 py-2 text-sm font-semibold text-white
                     shadow-sm hover:bg-vinho-escuro disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {pending ? 'Criando…' : 'Criar ciclo'}
        </button>
        <a
          href="/dashboard/ciclos"
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium
                     text-gray-700 hover:bg-gray-50"
        >
          Cancelar
        </a>
      </div>
    </form>
  )
}
