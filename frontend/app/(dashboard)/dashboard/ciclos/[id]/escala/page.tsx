import { notFound } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'

type EscalaItem = {
  celebracao_id:           string
  data:                    string
  horario:                 string
  membro_id:               string | null
  nome_membro:             string | null
  justificativa_algoritmo: string
}

type ResultadoEscala = {
  total_escalados:     number
  vagas_sem_cobertura: number
  escala:              EscalaItem[]
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function formatarHorario(horario: string) {
  return horario.slice(0, 5)
}

type Props = { params: Promise<{ id: string }> }

export default async function EscalaPage({ params }: Props) {
  const { id } = await params

  let resultado: ResultadoEscala

  try {
    resultado = await apiFetch<ResultadoEscala>(`/api/ciclos/${id}/escala`)
  } catch {
    return notFound()
  }

  const cobertura = resultado.total_escalados + resultado.vagas_sem_cobertura > 0
    ? Math.round(
        (resultado.total_escalados /
          (resultado.total_escalados + resultado.vagas_sem_cobertura)) *
          100,
      )
    : 0

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-gray-900">Escala gerada</h1>
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span>
            <span className="font-semibold text-green-700">{resultado.total_escalados}</span> escalados
          </span>
          {resultado.vagas_sem_cobertura > 0 && (
            <span>
              <span className="font-semibold text-red-600">{resultado.vagas_sem_cobertura}</span> sem cobertura
            </span>
          )}
          <span className="text-gray-400">{cobertura}% coberto</span>
        </div>
      </div>

      {/* Tabela */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-gray-600 w-32">Data</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-600 w-16">Horário</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-600 w-40">Membro</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-600">Justificativa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {resultado.escala.map((item) => (
              <tr
                key={item.celebracao_id}
                className={item.membro_id ? 'bg-white' : 'bg-red-50'}
              >
                <td className="px-4 py-3 text-gray-700">{formatarData(item.data)}</td>
                <td className="px-4 py-3 text-gray-700">{formatarHorario(item.horario)}</td>
                <td className="px-4 py-3">
                  {item.nome_membro ? (
                    <span className="font-medium text-gray-900">{item.nome_membro}</span>
                  ) : (
                    <span className="text-red-600 font-medium">Sem cobertura</span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{item.justificativa_algoritmo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Link
        href={`/dashboard/ciclos/${id}`}
        className="inline-block text-sm text-blue-600 hover:underline"
      >
        ← Voltar para o ciclo
      </Link>
    </div>
  )
}
