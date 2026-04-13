import { apiFetch } from '@/lib/api'
import FormMembro from '@/components/membros/FormMembro'
import { criarMembro } from '../actions'

type Ministerio = { id: string; nome: string; tipo: string; ativo: boolean }

export default async function NovoMembroPage() {
  let ministerios: Ministerio[] = []

  try {
    ministerios = await apiFetch<Ministerio[]>('/api/ministerios?ativo=true')
  } catch {
    // estado vazio — backend indisponível
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Novo membro</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Preencha os dados do membro pastoral.
        </p>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <FormMembro
          action={criarMembro}
          ministerios={ministerios}
          submitLabel="Cadastrar membro"
        />
      </div>
    </div>
  )
}
