import { notFound } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import FormMinisterio from '@/components/ministerios/FormMinisterio'
import { editarMinisterio } from '../actions'

type Ministerio = {
  id: string
  nome: string
  tipo: string
  ativo: boolean
}

type Props = { params: Promise<{ id: string }> }

export default async function EditarMinisterioPage({ params }: Props) {
  const { id } = await params

  let ministerio: Ministerio

  try {
    // Reutiliza o GET / e filtra localmente (não há GET /:id individual no backend ainda)
    const lista = await apiFetch<Ministerio[]>('/api/ministerios')
    const encontrado = lista.find((m) => m.id === id)
    if (!encontrado) return notFound()
    ministerio = encontrado
  } catch {
    return notFound()
  }

  // Cria versão curried da action com o id fixado
  const action = editarMinisterio.bind(null, id)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Editar ministério</h1>
        <p className="mt-0.5 text-sm text-gray-500">{ministerio.nome}</p>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <FormMinisterio
          action={action}
          initialValues={{ nome: ministerio.nome, tipo: ministerio.tipo }}
          submitLabel="Salvar alterações"
        />
      </div>

      {/* Status do ministério */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-gray-700">Status</h2>
        <p className="mt-1 text-sm text-gray-500">
          {ministerio.ativo
            ? 'Ministério ativo. Para desativar, use a opção na lista de ministérios.'
            : 'Ministério inativo. Para reativar, use a opção na lista de ministérios.'}
        </p>
      </div>
    </div>
  )
}
