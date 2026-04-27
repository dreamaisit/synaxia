import { createClient } from '@/lib/supabase/server'
import ConfiguracoesForm from './ConfiguracoesForm'

export default async function ConfiguracoesPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: paroquia } = await supabase
    .from('paroquias')
    .select('nome, cidade, diocese, telefone')
    .single()

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#81090A]">Configurações</h1>
        <p className="text-[#6B5B55] text-sm mt-1">
          Dados da paróquia exibidos na programação litúrgica.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <ConfiguracoesForm
          nome={paroquia?.nome ?? ''}
          cidade={paroquia?.cidade ?? ''}
          diocese={paroquia?.diocese ?? ''}
          telefone={paroquia?.telefone ?? ''}
          email={user?.email ?? ''}
        />
      </div>
    </div>
  )
}
