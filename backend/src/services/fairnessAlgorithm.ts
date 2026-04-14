import type { SupabaseClient } from '@supabase/supabase-js'

// ── Tipos públicos ─────────────────────────────────────────────────────────────

export type ExcecaoRecorrente = {
  tipo:       string         // 'dia_semana' | 'dia_mes' | 'ultimo_dia_semana_mes'
  dia_semana: number | null  // 0 = domingo … 6 = sábado
  dia_mes:    number | null  // 1–31
}

export type MembroComHistorico = {
  id:                   string
  nome:                 string
  lastParticipationDate: Date | null  // null = nunca serviu
  excecoes:             ExcecaoRecorrente[]
}

export type CelebracaoInput = {
  id:         string
  data:       string        // YYYY-MM-DD
  horario:    string        // HH:MM
  tipo_missa: string | null
}

export type AtribuicaoCelebracao = {
  celebracaoId:           string
  membroId:               string | null
  nomeMembroEscalado:     string | null
  justificativa_algoritmo: string
}

export type AlgorithmInput = {
  celebracoes:     CelebracaoInput[]
  membros:         MembroComHistorico[]
  // membro_id → Set de celebracao_id onde disponivel=true
  disponibilidades: Map<string, Set<string>>
  referencia:       Date   // data-base para calcular "há N dias" (geralmente hoje)
}

export type ResultadoEscala = {
  total_escalados:     number
  vagas_sem_cobertura: number
  escala:              Array<{
    celebracao_id:    string
    data:             string
    horario:          string
    membro_id:        string | null
    nome_membro:      string | null
    justificativa_algoritmo: string
  }>
}

// ── Funções puras (testáveis sem DB) ──────────────────────────────────────────

/**
 * Verifica se uma exceção recorrente se aplica à data informada.
 */
export function verificarExcecao(exc: ExcecaoRecorrente, dataStr: string): boolean {
  const [ano, mes, dia] = dataStr.split('-').map(Number)
  const date = new Date(ano, mes - 1, dia)

  if (exc.tipo === 'dia_semana' && exc.dia_semana !== null) {
    return date.getDay() === exc.dia_semana
  }

  if (exc.tipo === 'dia_mes' && exc.dia_mes !== null) {
    return dia === exc.dia_mes
  }

  if (exc.tipo === 'ultimo_dia_semana_mes' && exc.dia_semana !== null) {
    if (date.getDay() !== exc.dia_semana) return false
    // É o último se adicionar 7 dias muda o mês
    const proximaSemana = new Date(ano, mes - 1, dia + 7)
    return proximaSemana.getMonth() !== date.getMonth()
  }

  return false
}

/**
 * Verifica se um membro deve ser excluído de uma celebração por exceção recorrente.
 */
export function membroExcluidoPorExcecao(
  excecoes: ExcecaoRecorrente[],
  dataStr: string,
): boolean {
  return excecoes.some((exc) => verificarExcecao(exc, dataStr))
}

/**
 * Calcula dias desde o último serviço. Retorna null se nunca serviu.
 */
export function calcularDiasDesdeUltimoServico(
  lastDate: Date | null,
  referencia: Date,
): number | null {
  if (!lastDate) return null
  const diffMs = referencia.getTime() - lastDate.getTime()
  return Math.floor(diffMs / (1000 * 60 * 60 * 24))
}

/**
 * Algoritmo de justiça — função pura.
 *
 * Para cada celebração:
 * 1. Filtra membros elegíveis (disponível + sem exceção)
 * 2. Ordena por last_participation_date ASC (nulls = maior prioridade)
 * 3. Agrupa empatados e sorteia aleatoriamente entre eles
 * 4. Retorna atribuição com justificativa
 */
export function executarAlgoritmo(input: AlgorithmInput): AtribuicaoCelebracao[] {
  const { celebracoes, membros, disponibilidades, referencia } = input

  return celebracoes.map((cel) => {
    // Conjunto de membros que marcaram disponível para esta celebração
    const disponiveis = disponibilidades.get(cel.id) ?? new Set<string>()

    // Filtra elegíveis: disponível + sem exceção recorrente
    const elegiveis = membros.filter((m) => {
      if (!disponiveis.has(m.id)) return false
      if (membroExcluidoPorExcecao(m.excecoes, cel.data)) return false
      return true
    })

    if (elegiveis.length === 0) {
      return {
        celebracaoId:            cel.id,
        membroId:                null,
        nomeMembroEscalado:      null,
        justificativa_algoritmo: 'Sem cobertura — nenhum membro disponível para esta celebração.',
      }
    }

    // Ordena por last_participation_date ASC
    // null (nunca serviu) tem prioridade máxima → trata como -Infinity
    const ordenados = [...elegiveis].sort((a, b) => {
      const ta = a.lastParticipationDate?.getTime() ?? -Infinity
      const tb = b.lastParticipationDate?.getTime() ?? -Infinity
      return ta - tb
    })

    // Agrupa empatados (mesma data ou ambos nunca serviram)
    const primeiroTs = ordenados[0].lastParticipationDate?.getTime() ?? null
    const empatados = ordenados.filter((m) => {
      const ts = m.lastParticipationDate?.getTime() ?? null
      return ts === primeiroTs
    })

    // Sorteio aleatório entre empatados
    const escolhido = empatados[Math.floor(Math.random() * empatados.length)]

    // Monta justificativa
    const dias = calcularDiasDesdeUltimoServico(escolhido.lastParticipationDate, referencia)
    let justificativa: string

    if (dias === null) {
      if (empatados.length > 1) {
        justificativa =
          `${escolhido.nome} escalado(a) — nunca serviu, ` +
          `sorteado(a) entre ${empatados.length} empatados.`
      } else {
        justificativa = `${escolhido.nome} escalado(a) — nunca serviu, único(a) elegível.`
      }
    } else if (empatados.length > 1) {
      justificativa =
        `${escolhido.nome} escalado(a) — último serviço há ${dias} dia(s), ` +
        `sorteado(a) entre ${empatados.length} empatados.`
    } else {
      justificativa =
        `${escolhido.nome} escalado(a) — último serviço há ${dias} dia(s), disponível.`
    }

    return {
      celebracaoId:            cel.id,
      membroId:                escolhido.id,
      nomeMembroEscalado:      escolhido.nome,
      justificativa_algoritmo: justificativa,
    }
  })
}

// ── Serviço com DB ─────────────────────────────────────────────────────────────

/**
 * Orquestra a geração de escala para um ciclo completo:
 * busca dados, executa algoritmo, persiste resultados.
 */
export async function gerarEscalaCiclo(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  cicloId: string,
): Promise<ResultadoEscala> {
  // 1. Busca ciclo
  const { data: ciclo, error: cicloErr } = await supabase
    .from('ciclos')
    .select('id, ministerio_id, nome, data_inicio')
    .eq('id', cicloId)
    .single()

  if (cicloErr || !ciclo) throw new Error('Ciclo não encontrado.')

  // 2. Busca celebrações ordenadas
  const { data: celebracoesRaw, error: celErr } = await supabase
    .from('celebracoes')
    .select('id, data, horario, tipo_missa')
    .eq('ciclo_id', cicloId)
    .order('data')
    .order('horario')

  if (celErr) throw celErr
  const celebracoes: CelebracaoInput[] = celebracoesRaw ?? []
  if (celebracoes.length === 0) throw new Error('O ciclo não possui celebrações.')

  const celebracaoIds = celebracoes.map((c) => c.id)

  // 3. Busca membros ativos do ministério com exceções
  const { data: vinculos, error: vincErr } = await supabase
    .from('membro_ministerio')
    .select('membros!inner(id, nome, ativo, excecoes_recorrentes(tipo, dia_semana, dia_mes))')
    .eq('ministerio_id', ciclo.ministerio_id)

  if (vincErr) throw vincErr

  const membrosRaw = (vinculos ?? [])
    .map((v) => v.membros as unknown as {
      id: string
      nome: string
      ativo: boolean
      excecoes_recorrentes: ExcecaoRecorrente[]
    })
    .filter((m) => m.ativo)

  // 4. Busca disponibilidades (disponivel=true) para as celebrações do ciclo
  const { data: dispsRaw, error: dispErr } = await supabase
    .from('disponibilidades')
    .select('membro_id, celebracao_id')
    .in('celebracao_id', celebracaoIds)
    .eq('disponivel', true)

  if (dispErr) throw dispErr

  // Monta Map: celebracao_id → Set<membro_id>
  const disponibilidades = new Map<string, Set<string>>()
  for (const { membro_id, celebracao_id } of dispsRaw ?? []) {
    if (!disponibilidades.has(celebracao_id)) {
      disponibilidades.set(celebracao_id, new Set())
    }
    disponibilidades.get(celebracao_id)!.add(membro_id)
  }

  // 5. Busca last_participation_date de cada membro
  //    = MAX(celebracoes.data) de escalas ANTES da data_inicio do ciclo atual
  const membroIds = membrosRaw.map((m) => m.id)
  let lastParticipationMap = new Map<string, Date>()

  if (membroIds.length > 0) {
    const { data: historicoRaw } = await supabase
      .from('escalas')
      .select('membro_id, celebracoes!inner(data)')
      .in('membro_id', membroIds)
      .lt('celebracoes.data', ciclo.data_inicio)   // apenas celebrações anteriores ao ciclo

    for (const row of historicoRaw ?? []) {
      const cel = row.celebracoes as unknown as { data: string }
      const dataServico = new Date(cel.data)
      const atual = lastParticipationMap.get(row.membro_id)
      if (!atual || dataServico > atual) {
        lastParticipationMap.set(row.membro_id, dataServico)
      }
    }
  }

  // 6. Monta estrutura para o algoritmo
  const membros: MembroComHistorico[] = membrosRaw.map((m) => ({
    id:                    m.id,
    nome:                  m.nome,
    lastParticipationDate: lastParticipationMap.get(m.id) ?? null,
    excecoes:              m.excecoes_recorrentes ?? [],
  }))

  // 7. Executa algoritmo puro
  const atribuicoes = executarAlgoritmo({
    celebracoes,
    membros,
    disponibilidades,
    referencia: new Date(),
  })

  // 8. Delete escalas existentes do ciclo (idempotência)
  await supabase
    .from('escalas')
    .delete()
    .in('celebracao_id', celebracaoIds)

  // 9. Insert novas escalas (apenas atribuições com membro)
  const rows = atribuicoes
    .filter((a) => a.membroId !== null)
    .map((a) => ({
      celebracao_id:           a.celebracaoId,
      ministerio_id:           ciclo.ministerio_id,
      membro_id:               a.membroId,
      justificativa_algoritmo: a.justificativa_algoritmo,
      status:                  'pendente',
    }))

  if (rows.length > 0) {
    const { error: insErr } = await supabase.from('escalas').insert(rows)
    if (insErr) throw insErr
  }

  // 10. Atualiza status do ciclo para 'escalado'
  await supabase.from('ciclos').update({ status: 'escalado' }).eq('id', cicloId)

  // 11. Monta resultado
  const celMap = new Map(celebracoes.map((c) => [c.id, c]))
  const total_escalados = atribuicoes.filter((a) => a.membroId !== null).length
  const vagas_sem_cobertura = atribuicoes.filter((a) => a.membroId === null).length

  return {
    total_escalados,
    vagas_sem_cobertura,
    escala: atribuicoes.map((a) => ({
      celebracao_id:           a.celebracaoId,
      data:                    celMap.get(a.celebracaoId)!.data,
      horario:                 celMap.get(a.celebracaoId)!.horario,
      membro_id:               a.membroId,
      nome_membro:             a.nomeMembroEscalado,
      justificativa_algoritmo: a.justificativa_algoritmo,
    })),
  }
}
