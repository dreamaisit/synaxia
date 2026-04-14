import { describe, it, expect } from 'vitest'
import {
  verificarExcecao,
  membroExcluidoPorExcecao,
  calcularDiasDesdeUltimoServico,
  executarAlgoritmo,
  type ExcecaoRecorrente,
  type MembroComHistorico,
  type CelebracaoInput,
  type AlgorithmInput,
} from './fairnessAlgorithm.js'

// ── Helpers ────────────────────────────────────────────────────────────────────

function makeMembro(
  id: string,
  nome: string,
  lastDate: Date | null = null,
  excecoes: ExcecaoRecorrente[] = [],
): MembroComHistorico {
  return { id, nome, lastParticipationDate: lastDate, excecoes }
}

function makeCelebracao(id: string, data: string): CelebracaoInput {
  return { id, data, horario: '10:00', tipo_missa: null }
}

function makeInput(
  celebracoes: CelebracaoInput[],
  membros: MembroComHistorico[],
  dispMap: Record<string, string[]> = {},
): AlgorithmInput {
  const disponibilidades = new Map<string, Set<string>>()
  for (const [celId, memIds] of Object.entries(dispMap)) {
    disponibilidades.set(celId, new Set(memIds))
  }
  return { celebracoes, membros, disponibilidades, referencia: new Date('2026-04-13') }
}

// ── verificarExcecao ───────────────────────────────────────────────────────────

describe('verificarExcecao', () => {
  it('dia_semana: retorna true quando o dia bate', () => {
    // 2026-04-12 é domingo (0)
    const exc: ExcecaoRecorrente = { tipo: 'dia_semana', dia_semana: 0, dia_mes: null }
    expect(verificarExcecao(exc, '2026-04-12')).toBe(true)
  })

  it('dia_semana: retorna false quando o dia não bate', () => {
    // 2026-04-13 é segunda-feira (1)
    const exc: ExcecaoRecorrente = { tipo: 'dia_semana', dia_semana: 0, dia_mes: null }
    expect(verificarExcecao(exc, '2026-04-13')).toBe(false)
  })

  it('dia_mes: retorna true quando o dia do mês bate', () => {
    const exc: ExcecaoRecorrente = { tipo: 'dia_mes', dia_semana: null, dia_mes: 13 }
    expect(verificarExcecao(exc, '2026-04-13')).toBe(true)
  })

  it('dia_mes: retorna false quando o dia do mês não bate', () => {
    const exc: ExcecaoRecorrente = { tipo: 'dia_mes', dia_semana: null, dia_mes: 15 }
    expect(verificarExcecao(exc, '2026-04-13')).toBe(false)
  })

  it('ultimo_dia_semana_mes: retorna true no último domingo de abril', () => {
    // 2026-04-26 é o último domingo de abril
    const exc: ExcecaoRecorrente = { tipo: 'ultimo_dia_semana_mes', dia_semana: 0, dia_mes: null }
    expect(verificarExcecao(exc, '2026-04-26')).toBe(true)
  })

  it('ultimo_dia_semana_mes: retorna false em domingo que não é o último', () => {
    // 2026-04-19 é domingo, mas não o último
    const exc: ExcecaoRecorrente = { tipo: 'ultimo_dia_semana_mes', dia_semana: 0, dia_mes: null }
    expect(verificarExcecao(exc, '2026-04-19')).toBe(false)
  })

  it('ultimo_dia_semana_mes: retorna false quando o dia_semana não bate', () => {
    // 2026-04-26 é domingo; exceção é para sábado (6)
    const exc: ExcecaoRecorrente = { tipo: 'ultimo_dia_semana_mes', dia_semana: 6, dia_mes: null }
    expect(verificarExcecao(exc, '2026-04-26')).toBe(false)
  })

  it('tipo desconhecido: retorna false', () => {
    const exc = { tipo: 'outro', dia_semana: 0, dia_mes: null } as ExcecaoRecorrente
    expect(verificarExcecao(exc, '2026-04-12')).toBe(false)
  })
})

// ── membroExcluidoPorExcecao ───────────────────────────────────────────────────

describe('membroExcluidoPorExcecao', () => {
  it('exclui quando uma exceção se aplica', () => {
    const excecoes: ExcecaoRecorrente[] = [
      { tipo: 'dia_semana', dia_semana: 0, dia_mes: null },
    ]
    expect(membroExcluidoPorExcecao(excecoes, '2026-04-12')).toBe(true)
  })

  it('não exclui quando nenhuma exceção se aplica', () => {
    const excecoes: ExcecaoRecorrente[] = [
      { tipo: 'dia_semana', dia_semana: 6, dia_mes: null },
    ]
    expect(membroExcluidoPorExcecao(excecoes, '2026-04-12')).toBe(false)
  })

  it('retorna false para lista vazia de exceções', () => {
    expect(membroExcluidoPorExcecao([], '2026-04-12')).toBe(false)
  })
})

// ── calcularDiasDesdeUltimoServico ────────────────────────────────────────────

describe('calcularDiasDesdeUltimoServico', () => {
  it('retorna null quando nunca serviu', () => {
    expect(calcularDiasDesdeUltimoServico(null, new Date('2026-04-13'))).toBeNull()
  })

  it('retorna 0 quando serviu hoje', () => {
    const ref = new Date('2026-04-13')
    expect(calcularDiasDesdeUltimoServico(new Date('2026-04-13'), ref)).toBe(0)
  })

  it('retorna 7 quando serviu há uma semana', () => {
    const ref = new Date('2026-04-13')
    expect(calcularDiasDesdeUltimoServico(new Date('2026-04-06'), ref)).toBe(7)
  })

  it('retorna 30 quando serviu há 30 dias', () => {
    const ref = new Date('2026-04-13')
    expect(calcularDiasDesdeUltimoServico(new Date('2026-03-14'), ref)).toBe(30)
  })
})

// ── executarAlgoritmo ─────────────────────────────────────────────────────────

describe('executarAlgoritmo', () => {
  it('sem cobertura quando nenhum membro disponível', () => {
    const cel = makeCelebracao('cel1', '2026-04-20')
    const membro = makeMembro('m1', 'João')
    const input = makeInput([cel], [membro], {}) // sem disponibilidade

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBeNull()
    expect(result.nomeMembroEscalado).toBeNull()
    expect(result.justificativa_algoritmo).toContain('Sem cobertura')
  })

  it('escala o único membro disponível', () => {
    const cel = makeCelebracao('cel1', '2026-04-20')
    const membro = makeMembro('m1', 'Maria')
    const input = makeInput([cel], [membro], { cel1: ['m1'] })

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBe('m1')
    expect(result.nomeMembroEscalado).toBe('Maria')
  })

  it('prioriza quem nunca serviu sobre quem já serviu', () => {
    const cel = makeCelebracao('cel1', '2026-04-20')
    const nunca = makeMembro('m1', 'Ana', null)
    const jaServiu = makeMembro('m2', 'Carlos', new Date('2026-01-01'))
    const input = makeInput([cel], [nunca, jaServiu], { cel1: ['m1', 'm2'] })

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBe('m1')
  })

  it('prioriza quem serviu há mais tempo', () => {
    const cel = makeCelebracao('cel1', '2026-04-20')
    const antigo = makeMembro('m1', 'Pedro', new Date('2026-01-01'))
    const recente = makeMembro('m2', 'Lucas', new Date('2026-03-01'))
    const input = makeInput([cel], [antigo, recente], { cel1: ['m1', 'm2'] })

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBe('m1')
  })

  it('exclui membro com exceção dia_semana mesmo disponível', () => {
    // 2026-04-19 é domingo (0)
    const cel = makeCelebracao('cel1', '2026-04-19')
    const excluido = makeMembro('m1', 'Excluído', null, [
      { tipo: 'dia_semana', dia_semana: 0, dia_mes: null },
    ])
    const elegivel = makeMembro('m2', 'Elegível', null)
    const input = makeInput([cel], [excluido, elegivel], { cel1: ['m1', 'm2'] })

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBe('m2')
  })

  it('exclui membro com exceção dia_mes mesmo disponível', () => {
    // Celebração no dia 19
    const cel = makeCelebracao('cel1', '2026-04-19')
    const excluido = makeMembro('m1', 'Excluído', null, [
      { tipo: 'dia_mes', dia_semana: null, dia_mes: 19 },
    ])
    const elegivel = makeMembro('m2', 'Elegível', null)
    const input = makeInput([cel], [excluido, elegivel], { cel1: ['m1', 'm2'] })

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBe('m2')
  })

  it('exclui membro com exceção ultimo_dia_semana_mes no último domingo', () => {
    // 2026-04-26 é o último domingo de abril
    const cel = makeCelebracao('cel1', '2026-04-26')
    const excluido = makeMembro('m1', 'Excluído', null, [
      { tipo: 'ultimo_dia_semana_mes', dia_semana: 0, dia_mes: null },
    ])
    const elegivel = makeMembro('m2', 'Elegível', null)
    const input = makeInput([cel], [excluido, elegivel], { cel1: ['m1', 'm2'] })

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBe('m2')
  })

  it('sem cobertura quando todos disponíveis são excluídos por exceção', () => {
    // 2026-04-19 é domingo
    const cel = makeCelebracao('cel1', '2026-04-19')
    const m = makeMembro('m1', 'Só um', null, [
      { tipo: 'dia_semana', dia_semana: 0, dia_mes: null },
    ])
    const input = makeInput([cel], [m], { cel1: ['m1'] })

    const [result] = executarAlgoritmo(input)

    expect(result.membroId).toBeNull()
    expect(result.justificativa_algoritmo).toContain('Sem cobertura')
  })

  it('justificativa menciona "nunca serviu" para membro sem histórico', () => {
    const cel = makeCelebracao('cel1', '2026-04-20')
    const membro = makeMembro('m1', 'Rita', null)
    const input = makeInput([cel], [membro], { cel1: ['m1'] })

    const [result] = executarAlgoritmo(input)

    expect(result.justificativa_algoritmo).toContain('nunca serviu')
  })

  it('justificativa menciona dias desde último serviço', () => {
    const cel = makeCelebracao('cel1', '2026-04-20')
    // referencia = 2026-04-13, último serviço = 2026-04-06 → 7 dias
    const membro = makeMembro('m1', 'Tiago', new Date('2026-04-06'))
    const input = makeInput([cel], [membro], { cel1: ['m1'] })

    const [result] = executarAlgoritmo(input)

    expect(result.justificativa_algoritmo).toContain('7 dia')
  })

  it('justificativa menciona sorteio quando há empatados (nunca serviram)', () => {
    const cel = makeCelebracao('cel1', '2026-04-20')
    const m1 = makeMembro('m1', 'Bruna', null)
    const m2 = makeMembro('m2', 'Flávia', null)
    const input = makeInput([cel], [m1, m2], { cel1: ['m1', 'm2'] })

    const [result] = executarAlgoritmo(input)

    expect(result.justificativa_algoritmo).toContain('sorteado')
    expect(result.justificativa_algoritmo).toContain('2 empatados')
  })

  it('processa múltiplas celebrações independentemente', () => {
    const cel1 = makeCelebracao('cel1', '2026-04-20')
    const cel2 = makeCelebracao('cel2', '2026-04-27')
    const membro = makeMembro('m1', 'Único', null)
    const input = makeInput(
      [cel1, cel2],
      [membro],
      { cel1: ['m1'], cel2: [] }, // disponível apenas na 1ª
    )

    const results = executarAlgoritmo(input)

    expect(results[0].membroId).toBe('m1')
    expect(results[1].membroId).toBeNull()
  })
})
