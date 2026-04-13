import { notFound } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import FormMembro from '@/components/membros/FormMembro'
import ExcecoesRecorrentes from '@/components/membros/ExcecoesRecorrentes'
import { editarMembro, toggleAtivoMembro } from '../actions'
import { criarExcecao, removerExcecao } from '../excecoes-actions'

type Ministerio = { id: string; nome: string; tipo: string; ativo: boolean }

type ExcecaoRecorrente = {
  id: string
  tipo: string
  dia_semana: number | null
  dia_mes: number | null
  descricao: string | null
  created_at: string
}

type MembroDetalhe = {
  id: string
  nome: string
  whatsapp: string
  email: string | null
  ativo: boolean
  ministerios: Ministerio[]
  excecoes: ExcecaoRecorrente[]
}

type Props = { params: Promise<{ id: string }> }

export default async function EditarMembroPage({ params }: Props) {
  const { id } = await params

  let membro: MembroDetalhe
  let ministerios: Ministerio[] = []

  try {
    const [m, min] = await Promise.all([
      apiFetch<MembroDetalhe>(`/api/membros/${id}`),
      apiFetch<Ministerio[]>('/api/ministerios?ativo=true'),
    ])
    membro = m
    ministerios = min
  } catch {
    return notFound()
  }

  const action = editarMembro.bind(null, id)
  const toggleAction = toggleAtivoMembro.bind(null, id, membro.ativo)
  const criarExcecaoAction = criarExcecao.bind(null, id)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Editar membro</h1>
        <p className="mt-0.5 text-sm text-gray-500">{membro.nome}</p>
      </div>

      {/* Dados principais */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Dados pessoais</h2>
        <FormMembro
          action={action}
          ministerios={ministerios}
          initialValues={{
            nome: membro.nome,
            whatsapp: membro.whatsapp,
            email: membro.email,
            ministerio_ids: membro.ministerios.map((m) => m.id),
          }}
          submitLabel="Salvar alterações"
        />
      </div>

      {/* Ministérios vinculados (somente leitura — vínculo via página dedicada futura) */}
      {membro.ministerios.length > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Ministérios vinculados</h2>
          <div className="flex flex-wrap gap-2">
            {membro.ministerios.map((m) => (
              <span
                key={m.id}
                className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1
                           text-sm font-medium text-blue-700"
              >
                {m.nome}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-gray-400">
            Para adicionar ou remover ministérios, use a página de cada ministério.
          </p>
        </div>
      )}

      {/* Exceções recorrentes */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <ExcecoesRecorrentes
          membroId={id}
          excecoes={membro.excecoes}
          criarExcecaoAction={criarExcecaoAction}
          removerExcecaoAction={removerExcecao}
        />
      </div>

      {/* Status */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-gray-700">Status</h2>
        <p className="mt-1 text-sm text-gray-500 mb-4">
          {membro.ativo
            ? 'Membro ativo. Participa dos ciclos de escalas.'
            : 'Membro inativo. Não será incluído em novos ciclos de escalas.'}
        </p>
        <form action={toggleAction}>
          <button
            type="submit"
            className={[
              'rounded-md px-4 py-2 text-sm font-semibold shadow-sm',
              membro.ativo
                ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200',
            ].join(' ')}
          >
            {membro.ativo ? 'Desativar membro' : 'Reativar membro'}
          </button>
        </form>
      </div>

      <div>
        <Link
          href="/dashboard/membros"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Voltar para membros
        </Link>
      </div>
    </div>
  )
}
