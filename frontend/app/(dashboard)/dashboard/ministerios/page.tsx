import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { toggleAtivoMinisterio } from './actions'

type Ministerio = {
  id: string
  nome: string
  tipo: string
  ativo: boolean
  created_at: string
}

const TIPO_LABEL: Record<string, string> = {
  liturgia:   'Liturgia',
  coral:      'Coral',
  mesce:      'MESCe',
  coroinhas:  'Coroinhas',
  'acólitos': 'Acólitos',
}

export default async function MinisteriosPage() {
  let ministerios: Ministerio[] = []

  try {
    ministerios = await apiFetch<Ministerio[]>('/api/ministerios')
  } catch {
    // estado vazio — backend indisponível
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Ministérios</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {ministerios.length} cadastrado{ministerios.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/dashboard/ministerios/novo"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white
                     shadow-sm hover:bg-blue-500"
        >
          + Novo ministério
        </Link>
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
                Tipo
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-500">
                Status
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ministerios.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">
                  Nenhum ministério cadastrado.{' '}
                  <Link href="/dashboard/ministerios/novo" className="text-blue-600 hover:underline">
                    Criar o primeiro
                  </Link>
                </td>
              </tr>
            ) : (
              ministerios.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{m.nome}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {TIPO_LABEL[m.tipo] ?? m.tipo}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                        m.ativo
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-500',
                      ].join(' ')}
                    >
                      {m.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/dashboard/ministerios/${m.id}`}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        Editar
                      </Link>
                      {/* Desativar / Reativar via Server Action */}
                      <form
                        action={toggleAtivoMinisterio.bind(null, m.id, m.ativo)}
                      >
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
