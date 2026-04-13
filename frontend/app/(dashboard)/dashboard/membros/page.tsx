import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { toggleAtivoMembro } from './actions'

type Ministerio = { id: string; nome: string; tipo: string }

type Membro = {
  id: string
  nome: string
  whatsapp: string
  email: string | null
  ativo: boolean
  created_at: string
  ministerios: Ministerio[]
}

export default async function MembrosPage({
  searchParams,
}: {
  searchParams: Promise<{ ministerio?: string; inativos?: string }>
}) {
  const { ministerio: ministerioFiltro, inativos } = await searchParams

  let membros: Membro[] = []
  let ministerios: Ministerio[] = []

  try {
    const [m, min] = await Promise.all([
      apiFetch<Membro[]>('/api/membros'),
      apiFetch<Ministerio[]>('/api/ministerios?ativo=true'),
    ])
    membros = m
    ministerios = min
  } catch {
    // estado vazio — backend indisponível
  }

  const mostrarInativos = inativos === 'true'

  const membrosFiltrados = membros.filter((m) => {
    if (!mostrarInativos && !m.ativo) return false
    if (mostrarInativos && m.ativo) return false
    if (ministerioFiltro && !(m.ministerios ?? []).some((min) => min.id === ministerioFiltro)) return false
    return true
  })

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Membros</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {membrosFiltrados.length} membro{membrosFiltrados.length !== 1 ? 's' : ''}
            {mostrarInativos ? ' inativos' : ' ativos'}
          </p>
        </div>
        <Link
          href="/dashboard/membros/novo"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white
                     shadow-sm hover:bg-blue-500"
        >
          + Novo membro
        </Link>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Toggle ativos/inativos */}
        <Link
          href={
            mostrarInativos
              ? `/dashboard/membros${ministerioFiltro ? `?ministerio=${ministerioFiltro}` : ''}`
              : `/dashboard/membros?inativos=true${ministerioFiltro ? `&ministerio=${ministerioFiltro}` : ''}`
          }
          className="text-sm text-blue-600 hover:underline"
        >
          {mostrarInativos ? 'Ver ativos' : 'Ver inativos'}
        </Link>

        {/* Filtro por ministério */}
        {ministerios.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">|</span>
            <span className="text-sm text-gray-600">Filtrar por:</span>
            <div className="flex flex-wrap gap-1">
              <Link
                href={`/dashboard/membros${mostrarInativos ? '?inativos=true' : ''}`}
                className={[
                  'rounded-full px-2.5 py-0.5 text-xs font-medium',
                  !ministerioFiltro
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                ].join(' ')}
              >
                Todos
              </Link>
              {ministerios.map((min) => (
                <Link
                  key={min.id}
                  href={`/dashboard/membros?ministerio=${min.id}${mostrarInativos ? '&inativos=true' : ''}`}
                  className={[
                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                    ministerioFiltro === min.id
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                  ].join(' ')}
                >
                  {min.nome}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-100 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                Nome
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                WhatsApp
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                Ministérios
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {membrosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">
                  Nenhum membro encontrado.{' '}
                  {!ministerioFiltro && !mostrarInativos && (
                    <Link href="/dashboard/membros/novo" className="text-blue-600 hover:underline">
                      Cadastrar o primeiro
                    </Link>
                  )}
                </td>
              </tr>
            ) : (
              membrosFiltrados.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{m.nome}</td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">{m.whatsapp}</td>
                  <td className="px-4 py-3">
                    {(m.ministerios ?? []).length === 0 ? (
                      <span className="text-gray-400 text-xs">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {(m.ministerios ?? []).map((min) => (
                          <span
                            key={min.id}
                            className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5
                                       text-xs font-medium text-blue-700"
                          >
                            {min.nome}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/dashboard/membros/${m.id}`}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        Editar
                      </Link>
                      <form action={toggleAtivoMembro.bind(null, m.id, m.ativo)}>
                        <button
                          type="submit"
                          className={[
                            'text-sm hover:underline',
                            m.ativo ? 'text-red-600' : 'text-green-600',
                          ].join(' ')}
                        >
                          {m.ativo ? 'Desativar' : 'Reativar'}
                        </button>
                      </form>
                    </div>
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
