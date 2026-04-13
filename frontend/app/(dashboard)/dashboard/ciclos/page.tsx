import Link from 'next/link'
import { apiFetch } from '@/lib/api'

type Ministerio = { id: string; nome: string }

type Ciclo = {
  id: string
  ministerio_id: string
  nome: string
  data_inicio: string
  data_fim: string
  deadline_disponibilidade: string
  status: 'rascunho' | 'coletando' | 'fechado' | 'escalado' | 'publicado'
  created_at: string
  ministerios: Ministerio | null
}

const STATUS_LABEL: Record<string, string> = {
  rascunho:   'Rascunho',
  coletando:  'Coletando',
  fechado:    'Fechado',
  escalado:   'Escalado',
  publicado:  'Publicado',
}

const STATUS_COLOR: Record<string, string> = {
  rascunho:  'bg-gray-100 text-gray-600',
  coletando: 'bg-yellow-100 text-yellow-800',
  fechado:   'bg-blue-100 text-blue-800',
  escalado:  'bg-purple-100 text-purple-800',
  publicado: 'bg-green-100 text-green-800',
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

export default async function CiclosPage({
  searchParams,
}: {
  searchParams: Promise<{ ministerio?: string }>
}) {
  const { ministerio: ministerioFiltro } = await searchParams

  let ciclos: Ciclo[] = []
  let ministerios: Ministerio[] = []

  try {
    const url = ministerioFiltro
      ? `/api/ciclos?ministerio_id=${ministerioFiltro}`
      : '/api/ciclos'

    const [c, m] = await Promise.all([
      apiFetch<Ciclo[]>(url),
      apiFetch<Ministerio[]>('/api/ministerios?ativo=true'),
    ])
    ciclos = c
    ministerios = m
  } catch {
    // estado vazio — backend indisponível
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Ciclos</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {ciclos.length} ciclo{ciclos.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/dashboard/ciclos/novo"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white
                     shadow-sm hover:bg-blue-500"
        >
          + Novo ciclo
        </Link>
      </div>

      {/* Filtro por ministério */}
      {ministerios.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          <Link
            href="/dashboard/ciclos"
            className={[
              'rounded-full px-3 py-1 text-xs font-medium',
              !ministerioFiltro
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
            ].join(' ')}
          >
            Todos
          </Link>
          {ministerios.map((m) => (
            <Link
              key={m.id}
              href={`/dashboard/ciclos?ministerio=${m.id}`}
              className={[
                'rounded-full px-3 py-1 text-xs font-medium',
                ministerioFiltro === m.id
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              ].join(' ')}
            >
              {m.nome}
            </Link>
          ))}
        </div>
      )}

      {/* Tabela */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-100 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                Ciclo
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                Ministério
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                Período
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                Status
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ciclos.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-400">
                  Nenhum ciclo encontrado.{' '}
                  {!ministerioFiltro && (
                    <Link href="/dashboard/ciclos/novo" className="text-blue-600 hover:underline">
                      Criar o primeiro
                    </Link>
                  )}
                </td>
              </tr>
            ) : (
              ciclos.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{c.nome}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {c.ministerios?.nome ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">
                    {formatarData(c.data_inicio)} → {formatarData(c.data_fim)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                        STATUS_COLOR[c.status] ?? 'bg-gray-100 text-gray-600',
                      ].join(' ')}
                    >
                      {STATUS_LABEL[c.status] ?? c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/dashboard/ciclos/${c.id}`}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      Ver detalhes
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
