type Celebracao = {
  id: string
  data: string
  horario: string
  tipo_missa: string | null
  ministerio_nome: string
  confirmados: number
  pendentes: number
  total_escala: number
}

function formatarData(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
}

function formatarHorario(horario: string) {
  // banco retorna "HH:MM:SS" ou "HH:MM"
  return horario.slice(0, 5)
}

type StatusPillProps = {
  confirmados: number
  pendentes: number
  total: number
}

function StatusPill({ confirmados, pendentes, total }: StatusPillProps) {
  if (total === 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
        Sem escala
      </span>
    )
  }
  const classes =
    pendentes > 0
      ? 'bg-yellow-100 text-yellow-800'
      : 'bg-green-100 text-green-800'
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
        classes,
      ].join(' ')}
    >
      {confirmados}/{total} conf.{pendentes > 0 ? ` · ${pendentes} pend.` : ''}
    </span>
  )
}

type Props = { celebracoes: Celebracao[] }

export default function TabelaCelebracoes({ celebracoes }: Props) {
  return (
    <section aria-label="Próximas celebrações">
      <h2 className="mb-3 text-sm font-semibold text-[#81090A]">
        Próximas celebrações
      </h2>

      <div className="overflow-hidden rounded-lg border border-[#BF9B89] bg-white">
        <table className="min-w-full divide-y divide-gray-100 text-sm">
          <thead className="bg-[#FAF7F2]">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-[#6B5B55]">
                Data
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-[#6B5B55]">
                Horário
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-[#6B5B55]">
                Tipo
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-[#6B5B55]">
                Ministério
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-[#6B5B55]">
                Escala
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {celebracoes.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-gray-400"
                >
                  Nenhuma celebração próxima.
                </td>
              </tr>
            ) : (
              celebracoes.map((cel, i) => (
                <tr key={cel.id} className={[i % 2 === 0 ? 'bg-white' : 'bg-[#FAF7F2]', 'transition-colors'].join(' ')}>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-900">
                    {formatarData(cel.data)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                    {formatarHorario(cel.horario)}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {cel.tipo_missa ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {cel.ministerio_nome || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      confirmados={cel.confirmados}
                      pendentes={cel.pendentes}
                      total={cel.total_escala}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
