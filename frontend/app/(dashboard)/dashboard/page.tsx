import { redirect } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { createClient } from '@/lib/supabase/server'
import PainelIndicadores from '@/components/dashboard/PainelIndicadores'
import StatusBarCiclo from '@/components/dashboard/StatusBarCiclo'
import CardCobertura from '@/components/dashboard/CardCobertura'
import TabelaCelebracoes from '@/components/dashboard/TabelaCelebracoes'

type DashboardData = {
  ciclo_ativo: {
    id: string
    nome: string
    status: string
    data_inicio: string
    data_fim: string
    deadline_disponibilidade: string
    percentual_cobertura: number
  } | null
  ministerios: Array<{
    id: string
    nome: string
    tipo: string
    membros_ativos: number
    taxa_resposta: number
    cobertura: 'verde' | 'amarelo' | 'vermelho'
  }>
  celebracoes_proximas: Array<{
    id: string
    data: string
    horario: string
    tipo_missa: string | null
    ministerio_nome: string
    confirmados: number
    pendentes: number
    total_escala: number
  }>
  indicadores: {
    membros_ativos: number
    taxa_resposta_geral: number
    total_confirmados: number
    ciclos_publicados_ano: number
  }
}

const EMPTY_DATA: DashboardData = {
  ciclo_ativo: null,
  ministerios: [],
  celebracoes_proximas: [],
  indicadores: {
    membros_ativos: 0,
    taxa_resposta_geral: 0,
    total_confirmados: 0,
    ciclos_publicados_ano: 0,
  },
}

export default async function DashboardPage() {
  let data: DashboardData = EMPTY_DATA

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Guard de onboarding: pároco ou coordenador sem setup concluído
  const { data: usuario } = await supabase
    .from('usuarios')
    .select('papel, paroquia_id')
    .eq('id', user?.id ?? '')
    .single()

  if (usuario && ['paroco', 'coordenador'].includes(usuario.papel)) {
    // Sem paróquia vinculada → wizard ainda não iniciado
    if (!usuario.paroquia_id) {
      redirect('/onboarding')
    }

    const { data: paroquia } = await supabase
      .from('paroquias')
      .select('onboarding_completo')
      .eq('id', usuario.paroquia_id)
      .single()

    if (paroquia && !paroquia.onboarding_completo) {
      redirect('/onboarding')
    }
  }

  const nome =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'coordenador'

  try {
    data = await apiFetch<DashboardData>('/api/dashboard')
  } catch (err) {
    // Backend indisponível ou erro inesperado → exibe estado vazio
    // O erro é logado mas não derruba a página
    console.error('[dashboard] falha ao buscar dados:', err)
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Cabeçalho */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[#81090A]">
          Bom dia, {nome}! 👋
        </h1>
        <p className="text-[#6B5B55] text-sm mt-1">
          Aqui está o resumo das suas pastorais hoje.
        </p>
      </div>

      {/* Ciclo ativo */}
      <StatusBarCiclo ciclo={data.ciclo_ativo} />

      {/* KPIs */}
      <PainelIndicadores indicadores={data.indicadores} />

      {/* Cards por ministério */}
      <section aria-label="Ministérios">
        <h2 className="mb-3 text-sm font-semibold text-[#81090A]">
          Ministérios
        </h2>
        {data.ministerios.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 bg-white px-6 py-8 text-center text-sm text-gray-400">
            Nenhum ministério cadastrado.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.ministerios.map((ministerio) => (
              <CardCobertura key={ministerio.id} ministerio={ministerio} />
            ))}
          </div>
        )}
      </section>

      {/* Próximas celebrações */}
      <TabelaCelebracoes celebracoes={data.celebracoes_proximas} />
    </div>
  )
}
