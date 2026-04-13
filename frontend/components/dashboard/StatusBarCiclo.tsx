type CicloAtivo = {
  id: string
  nome: string
  status: string
  data_inicio: string
  data_fim: string
  deadline_disponibilidade: string
  percentual_cobertura: number
} | null

const STATUS_CONFIG: Record<string, { label: string; classes: string }> = {
  coletando: {
    label: 'Coletando disponibilidades',
    classes: 'bg-blue-100 text-blue-800',
  },
  fechado: {
    label: 'Fechado',
    classes: 'bg-gray-100 text-gray-700',
  },
  escalado: {
    label: 'Escala gerada',
    classes: 'bg-purple-100 text-purple-800',
  },
  publicado: {
    label: 'Publicado',
    classes: 'bg-green-100 text-green-800',
  },
}

function diasRestantes(isoDate: string): number {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const alvo = new Date(isoDate)
  alvo.setHours(0, 0, 0, 0)
  return Math.ceil((alvo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
}

function formatarData(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

type Props = { ciclo: CicloAtivo }

export default function StatusBarCiclo({ ciclo }: Props) {
  if (!ciclo) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-dashed border-gray-300 bg-white px-6 py-5">
        <div>
          <p className="text-sm font-medium text-gray-500">Nenhum ciclo ativo</p>
          <p className="mt-0.5 text-xs text-gray-400">
            Crie um novo ciclo para começar a coletar disponibilidades.
          </p>
        </div>
        {/* Botão será funcional quando a tela de ciclos for implementada */}
        <span className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white opacity-50 cursor-not-allowed">
          Novo ciclo
        </span>
      </div>
    )
  }

  const config = STATUS_CONFIG[ciclo.status] ?? {
    label: ciclo.status,
    classes: 'bg-gray-100 text-gray-700',
  }

  const diasDeadline = diasRestantes(ciclo.deadline_disponibilidade.split('T')[0]!)
  const cobertura = Math.min(100, Math.max(0, ciclo.percentual_cobertura))

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Título e badge */}
        <div className="flex items-center gap-3">
          <h2 className="text-base font-semibold text-gray-900">{ciclo.nome}</h2>
          <span
            className={[
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
              config.classes,
            ].join(' ')}
          >
            {config.label}
          </span>
        </div>

        {/* Datas */}
        <p className="text-xs text-gray-400">
          {formatarData(ciclo.data_inicio)} → {formatarData(ciclo.data_fim)}
        </p>
      </div>

      {/* Barra de cobertura */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>Cobertura da escala</span>
          <span className="font-medium">{cobertura}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={[
              'h-full rounded-full transition-all',
              cobertura >= 80
                ? 'bg-green-500'
                : cobertura >= 50
                  ? 'bg-yellow-400'
                  : 'bg-red-400',
            ].join(' ')}
            style={{ width: `${cobertura}%` }}
          />
        </div>
      </div>

      {/* Deadline */}
      <p className="mt-3 text-xs text-gray-400">
        {diasDeadline > 0
          ? `Prazo de disponibilidade: ${diasDeadline} dia${diasDeadline !== 1 ? 's' : ''} restante${diasDeadline !== 1 ? 's' : ''}`
          : diasDeadline === 0
            ? 'Prazo de disponibilidade: hoje'
            : 'Prazo de disponibilidade encerrado'}
      </p>
    </div>
  )
}
