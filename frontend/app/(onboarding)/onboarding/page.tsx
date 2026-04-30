import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import WizardOrchestrator from './WizardOrchestrator'

export default async function OnboardingPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: usuario } = await supabase
    .from('usuarios')
    .select('papel, username')
    .eq('id', user.id)
    .single()

  const tipo: 'paroaco' | 'coordenador' =
    usuario?.papel === 'paroco' ? 'paroaco' : 'coordenador'

  const nomeUsuario =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email?.split('@')[0] ??
    'coordenador'

  return (
    <WizardOrchestrator
      tipo={tipo}
      nomeUsuario={nomeUsuario}
      usernameInicial={usuario?.username ?? undefined}
    />
  )
}
