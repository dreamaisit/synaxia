import type { FastifyPluginAsync } from 'fastify'

type Cobertura = 'verde' | 'amarelo' | 'vermelho'

function calcCobertura(taxa: number, temCiclo: boolean): Cobertura {
  if (!temCiclo) return 'vermelho'
  if (taxa >= 80) return 'verde'
  if (taxa >= 50) return 'amarelo'
  return 'vermelho'
}

type CicloRow = {
  id: string
  nome: string
  status: string
  data_inicio: string
  data_fim: string
  deadline_disponibilidade: string
  ministerio_id: string
}

const dashboardRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { supabase, paroquiaId } = request
    const hoje = new Date().toISOString().split('T')[0]!

    // ── 1. Ministérios da paróquia ─────────────────────────────────
    const { data: ministerios } = await supabase
      .from('ministerios')
      .select('id, nome, tipo')
      .eq('paroquia_id', paroquiaId)
      .order('nome')

    if (!ministerios?.length) {
      return {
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
    }

    const ministerioIds = ministerios.map((m) => m.id)

    // ── 2. Membros ativos + membros por ministério (batch) ─────────
    const [{ count: membrosAtivos }, { data: membrosMinis }] = await Promise.all([
      supabase
        .from('membros')
        .select('id', { count: 'exact', head: true })
        .eq('paroquia_id', paroquiaId)
        .eq('ativo', true),

      // Conta inscrições por ministério (aproximação: não filtra ativo em membros)
      supabase
        .from('membro_ministerio')
        .select('ministerio_id')
        .in('ministerio_id', ministerioIds),
    ])

    const membrosPorMini = new Map<string, number>()
    for (const mm of membrosMinis ?? []) {
      membrosPorMini.set(mm.ministerio_id, (membrosPorMini.get(mm.ministerio_id) ?? 0) + 1)
    }

    // ── 3. Ciclos ativos por ministério (um por ministério, o mais próximo) ──
    const { data: ciclosRaw } = await supabase
      .from('ciclos')
      .select('id, nome, status, data_inicio, data_fim, deadline_disponibilidade, ministerio_id')
      .in('ministerio_id', ministerioIds)
      .neq('status', 'rascunho')
      .gte('data_fim', hoje)
      .order('data_fim', { ascending: true })

    const cicloPorMini = new Map<string, CicloRow>()
    for (const ciclo of (ciclosRaw ?? []) as CicloRow[]) {
      if (!cicloPorMini.has(ciclo.ministerio_id)) {
        cicloPorMini.set(ciclo.ministerio_id, ciclo)
      }
    }

    const cicloAtivo: CicloRow | null = cicloPorMini.size > 0
      ? ([...cicloPorMini.values()][0] ?? null)
      : null

    // ── 4. Celebrações de todos os ciclos ativos ───────────────────
    const cicloIds = [...cicloPorMini.values()].map((c) => c.id)

    const { data: celebracoesRaw } = cicloIds.length
      ? await supabase
          .from('celebracoes')
          .select('id, data, horario, tipo_missa, ciclo_id')
          .in('ciclo_id', cicloIds)
          .order('data', { ascending: true })
          .order('horario', { ascending: true })
      : { data: [] }

    const celebracoes = celebracoesRaw ?? []
    const celebIds = celebracoes.map((c) => c.id)

    // ── 5. Disponibilidades + escalas + ciclos publicados (batch) ──
    const [disponibilidadesRes, escalasRes, ciclosPublicadosRes] = await Promise.all([
      celebIds.length
        ? supabase
            .from('disponibilidades')
            .select('celebracao_id, membro_id')
            .in('celebracao_id', celebIds)
        : Promise.resolve({ data: [] as { celebracao_id: string; membro_id: string }[] }),

      celebIds.length
        ? supabase
            .from('escalas')
            .select('celebracao_id, status')
            .in('celebracao_id', celebIds)
        : Promise.resolve({ data: [] as { celebracao_id: string; status: string }[] }),

      supabase
        .from('ciclos')
        .select('id', { count: 'exact', head: true })
        .in('ministerio_id', ministerioIds)
        .eq('status', 'publicado')
        .gte('data_inicio', `${new Date().getFullYear()}-01-01`),
    ])

    const disponibilidades = disponibilidadesRes.data ?? []
    const escalas = escalasRes.data ?? []
    const ciclosPublicadosAno = ciclosPublicadosRes.count ?? 0

    // ── 6. Índices auxiliares ──────────────────────────────────────
    // celebrações agrupadas por ciclo_id
    const celebPorCiclo = new Map<string, string[]>()
    for (const cel of celebracoes) {
      const arr = celebPorCiclo.get(cel.ciclo_id) ?? []
      arr.push(cel.id)
      celebPorCiclo.set(cel.ciclo_id, arr)
    }

    // ── 7. Métricas por ministério ─────────────────────────────────
    const ministeriosComMetricas = ministerios.map((ministerio) => {
      const ciclo = cicloPorMini.get(ministerio.id)
      const membrosNoMini = membrosPorMini.get(ministerio.id) ?? 0
      let taxaResposta = 0

      if (ciclo) {
        const celebsDoMini = celebPorCiclo.get(ciclo.id) ?? []
        const totalEsperado = membrosNoMini * celebsDoMini.length
        if (totalEsperado > 0) {
          const respostas = disponibilidades.filter((d) =>
            celebsDoMini.includes(d.celebracao_id),
          ).length
          taxaResposta = Math.min(100, Math.round((respostas / totalEsperado) * 100))
        }
      }

      return {
        id: ministerio.id,
        nome: ministerio.nome,
        tipo: ministerio.tipo,
        membros_ativos: membrosNoMini,
        taxa_resposta: taxaResposta,
        cobertura: calcCobertura(taxaResposta, !!ciclo),
      }
    })

    // ── 8. Ciclo ativo com percentual de cobertura ─────────────────
    let cicloAtivoComCobertura = null
    if (cicloAtivo) {
      const celebsDoAtivo = celebPorCiclo.get(cicloAtivo.id) ?? []
      const celebsComEscala = new Set(
        escalas
          .filter((e) => celebsDoAtivo.includes(e.celebracao_id))
          .map((e) => e.celebracao_id),
      ).size
      const percentualCobertura = celebsDoAtivo.length > 0
        ? Math.round((celebsComEscala / celebsDoAtivo.length) * 100)
        : 0
      cicloAtivoComCobertura = { ...cicloAtivo, percentual_cobertura: percentualCobertura }
    }

    // ── 9. Próximas 10 celebrações (do ciclo ativo, a partir de hoje) ──
    const celebracoesProximas = celebracoes
      .filter((cel) =>
        cel.data >= hoje && (!cicloAtivo || cel.ciclo_id === cicloAtivo.id),
      )
      .slice(0, 10)
      .map((cel) => {
        const escalascel = escalas.filter((e) => e.celebracao_id === cel.id)
        const ministerio = cicloAtivo
          ? ministerios.find((m) => m.id === cicloAtivo.ministerio_id)
          : null
        return {
          id: cel.id,
          data: cel.data,
          horario: cel.horario,
          tipo_missa: cel.tipo_missa ?? null,
          ministerio_nome: ministerio?.nome ?? '',
          confirmados: escalascel.filter((e) => e.status === 'confirmado').length,
          pendentes: escalascel.filter((e) => e.status === 'pendente').length,
          total_escala: escalascel.length,
        }
      })

    // ── 10. Indicadores gerais ─────────────────────────────────────
    let taxaRespostaGeral = 0
    let totalConfirmados = 0

    if (cicloAtivo) {
      const celebsDoAtivo = celebPorCiclo.get(cicloAtivo.id) ?? []
      const membrosNoAtivo = membrosPorMini.get(cicloAtivo.ministerio_id) ?? 0
      const totalEsperado = membrosNoAtivo * celebsDoAtivo.length
      if (totalEsperado > 0) {
        const respostas = disponibilidades.filter((d) =>
          celebsDoAtivo.includes(d.celebracao_id),
        ).length
        taxaRespostaGeral = Math.min(100, Math.round((respostas / totalEsperado) * 100))
      }
      totalConfirmados = escalas.filter(
        (e) =>
          celebsDoAtivo.includes(e.celebracao_id) && e.status === 'confirmado',
      ).length
    }

    return {
      ciclo_ativo: cicloAtivoComCobertura,
      ministerios: ministeriosComMetricas,
      celebracoes_proximas: celebracoesProximas,
      indicadores: {
        membros_ativos: membrosAtivos ?? 0,
        taxa_resposta_geral: taxaRespostaGeral,
        total_confirmados: totalConfirmados,
        ciclos_publicados_ano: ciclosPublicadosAno,
      },
    }
  })
}

export default dashboardRoutes
