import { notFound } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { PublicarButton } from '@/components/escalas/PublicarButton'
import { EscalaTable } from '@/components/escalas/EscalaTable'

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

type ResultadoEscala = {
  ciclo_status:        string
  ministerio_id:       string
  total_escalados:     number
  vagas_sem_cobertura: number
  confirmados:         number
  pendentes_contagem:  number
  pediu_troca_contagem: number
  escala:              EscalaItem[]
  membros:             Membro[]
}

// ── Página ────────────────────────────────────────────────────────────────────

type Props = { params: Promise<{ id: string }> }

export default async function EscalaPage({ params }: Props) {
  const { id } = await params

  let resultado: ResultadoEscala
  try {
    resultado = await apiFetch<ResultadoEscala>(`/api/ciclos/${id}/escala`)
  } catch {
    return notFound()
  }

  const publicado    = resultado.ciclo_status === 'publicado'
  const totalLinhas  = resultado.total_escalados + resultado.vagas_sem_cobertura
  const cobertura    = totalLinhas > 0
    ? Math.round((resultado.total_escalados / totalLinhas) * 100)
    : 0

  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Revisão da escala</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {resultado.total_escalados} escalados · {resultado.vagas_sem_cobertura} sem cobertura
            {' · '}{cobertura}% de cobertura
          </p>
        </div>

        {/* Botão publicar — só quando escalado (não publicado ainda) */}
        {resultado.ciclo_status === 'escalado' && (
          <PublicarButton cicloId={id} />
        )}
      </div>

      {/* Painel de confirmações — só exibe após publicação */}
      {publicado && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-center">
            <p className="text-2xl font-bold text-green-700">{resultado.confirmados}</p>
            <p className="mt-1 text-sm font-medium text-green-600">✅ Confirmados</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-center">
            <p className="text-2xl font-bold text-gray-600">{resultado.pendentes_contagem}</p>
            <p className="mt-1 text-sm font-medium text-gray-500">⏳ Pendentes</p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-center">
            <p className="text-2xl font-bold text-amber-700">{resultado.pediu_troca_contagem}</p>
            <p className="mt-1 text-sm font-medium text-amber-600">🔄 Pediu troca</p>
          </div>
        </div>
      )}

      {/* Tabela interativa */}
      <EscalaTable
        cicloId={id}
        escala={resultado.escala}
        membros={resultado.membros}
        publicado={publicado}
      />

      <Link
        href={`/dashboard/ciclos/${id}`}
        className="inline-block text-sm text-blue-600 hover:underline"
      >
        ← Voltar para o ciclo
      </Link>
    </div>
  )
}
