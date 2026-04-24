type Indicadores = {
  membros_ativos: number
  taxa_resposta_geral: number
  total_confirmados: number
  ciclos_publicados_ano: number
}

type CardProps = {
  titulo: string
  valor: string | number
  descricao: string
}

function KpiCard({ titulo, valor, descricao }: CardProps) {
  return (
    <div className="rounded-lg border border-[#BF9B89] bg-[#FAF7F2] p-5">
      <p className="text-sm font-medium text-[#6B5B55]">{titulo}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-[#81090A]">
        {valor}
      </p>
      <p className="mt-1 text-xs text-[#6B5B55]">{descricao}</p>
    </div>
  )
}

type Props = { indicadores: Indicadores }

export default function PainelIndicadores({ indicadores }: Props) {
  const {
    membros_ativos,
    taxa_resposta_geral,
    total_confirmados,
    ciclos_publicados_ano,
  } = indicadores

  return (
    <section aria-label="Indicadores">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          titulo="Membros ativos"
          valor={membros_ativos.toLocaleString('pt-BR')}
          descricao="na paróquia"
        />
        <KpiCard
          titulo="Taxa de resposta"
          valor={`${taxa_resposta_geral}%`}
          descricao="no ciclo ativo"
        />
        <KpiCard
          titulo="Confirmados"
          valor={total_confirmados.toLocaleString('pt-BR')}
          descricao="na escala atual"
        />
        <KpiCard
          titulo="Ciclos publicados"
          valor={ciclos_publicados_ano}
          descricao={`em ${new Date().getFullYear()}`}
        />
      </div>
    </section>
  )
}
