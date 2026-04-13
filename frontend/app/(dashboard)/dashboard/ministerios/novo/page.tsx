import FormMinisterio from '@/components/ministerios/FormMinisterio'
import { criarMinisterio } from '../actions'

export default function NovoMinisterioPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Novo ministério</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Preencha os dados do ministério pastoral.
        </p>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <FormMinisterio action={criarMinisterio} submitLabel="Criar ministério" />
      </div>
    </div>
  )
}
