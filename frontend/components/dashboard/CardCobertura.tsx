type MinisterioCard = {
  id: string
  nome: string
  tipo: string
  membros_ativos: number
  taxa_resposta: number
  cobertura: 'verde' | 'amarelo' | 'vermelho'
}

const COBERTURA_CONFIG = {
  verde: {
    label: 'Boa cobertura',
    badge: 'bg-green-100 text-green-800',
    barra: 'bg-green-500',
  },
  amarelo: {
    label: 'Cobertura parcial',
    badge: 'bg-yellow-100 text-yellow-800',
    barra: 'bg-yellow-400',
  },
  vermelho: {
    label: 'Sem cobertura',
    badge: 'bg-red-100 text-red-800',
    barra: 'bg-red-400',
  },
}

const TIPO_LABEL: Record<string, string> = {
  liturgia:   'Liturgia',
  coral:      'Coral',
  mesce:      'MESCe',
  coroinhas:  'Coroinhas',
  'acólitos': 'Acólitos',
}

type Props = { ministerio: MinisterioCard }

export default function CardCobertura({ ministerio }: Props) {
  const config = COBERTURA_CONFIG[ministerio.cobertura]
  const taxa = Math.min(100, Math.max(0, ministerio.taxa_resposta))

  return (
    <div className="rounded-lg border border-[#BF9B89] bg-[#FAF7F2] p-5">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#81090A]">
            {ministerio.nome}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {TIPO_LABEL[ministerio.tipo] ?? ministerio.tipo}
          </p>
        </div>
        <span
          className={[
            'shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
            config.badge,
          ].join(' ')}
        >
          {config.label}
        </span>
      </div>

      {/* Métricas */}
      <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
        <span>
          <span className="font-medium text-gray-900">{ministerio.membros_ativos}</span>{' '}
          {ministerio.membros_ativos === 1 ? 'membro' : 'membros'}
        </span>
        <span>
          <span className="font-medium text-gray-900">{taxa}%</span> de resposta
        </span>
      </div>

      {/* Barra de taxa de resposta */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className={['h-full rounded-full transition-all', config.barra].join(' ')}
          style={{ width: `${taxa}%` }}
        />
      </div>
    </div>
  )
}
