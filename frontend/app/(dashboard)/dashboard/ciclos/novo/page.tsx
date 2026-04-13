import { apiFetch } from '@/lib/api'
import FormCiclo from '@/components/ciclos/FormCiclo'
import { criarCiclo } from '../actions'

type Ministerio = { id: string; nome: string; tipo: string; ativo: boolean }

export default async function NovoCicloPage() {
  let ministerios: Ministerio[] = []

  try {
    ministerios = await apiFetch<Ministerio[]>('/api/ministerios?ativo=true')
  } catch {
    // estado vazio — backend indisponível
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Novo ciclo</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Defina as celebrações e a janela de coleta de disponibilidade.
        </p>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <FormCiclo action={criarCiclo} ministerios={ministerios} />
      </div>
    </div>
  )
}
