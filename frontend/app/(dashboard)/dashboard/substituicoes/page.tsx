import { apiFetch } from '@/lib/api'
import { SubstituicoesList, type EscalaComSub, type Candidato } from '@/components/substituicoes/SubstituicoesList'

export default async function SubstituicoesPage() {
  let escalas: EscalaComSub[] = []

  try {
    escalas = await apiFetch<EscalaComSub[]>('/api/substituicoes')
  } catch {
    // estado vazio — backend indisponível
  }

  // Busca candidatos para cada escala em paralelo
  const candidatosLists = await Promise.all(
    escalas.map((e) =>
      apiFetch<Candidato[]>(`/api/substituicoes/candidatos/${e.id}`).catch(() => []),
    ),
  )

  const itens = escalas.map((escala, i) => ({
    escala,
    candidatos: candidatosLists[i],
  }))

  const urgentes = itens.filter(({ escala }) => {
    const latest = escala.substituicoes[0]
    if (!latest) return false
    const dias = Math.floor((Date.now() - new Date(latest.created_at).getTime()) / 86_400_000)
    return dias >= 3
  }).length

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Substituições</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {itens.length} pedido{itens.length !== 1 ? 's' : ''} pendente{itens.length !== 1 ? 's' : ''}
            {urgentes > 0 && (
              <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5
                               text-xs font-semibold text-red-700">
                {urgentes} urgente{urgentes > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>
      </div>

      <SubstituicoesList itens={itens} />
    </div>
  )
}
