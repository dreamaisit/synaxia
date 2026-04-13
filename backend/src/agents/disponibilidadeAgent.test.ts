import { describe, it, expect, vi, beforeEach } from 'vitest'

// ── vi.hoisted garante que mockCreate existe ANTES do vi.mock ser içado ────────
// vi.mock é hoisted para o topo do arquivo pelo Vitest. Variáveis declaradas
// com const/let não estão disponíveis nesse momento — vi.hoisted resolve isso.
const mockCreate = vi.hoisted(() => vi.fn())

// Usa uma classe ES6 no mock porque `new OpenAI()` exige um constructor real.
// Arrow functions e vi.fn().mockImplementation(arrowFn) não podem ser chamadas com `new`.
vi.mock('openai', () => ({
  default: class MockOpenAI {
    chat = { completions: { create: mockCreate } }
  },
}))

// imports após o vi.mock (ordem importa para o hoisting funcionar corretamente)
import { interpretarDisponibilidade } from './disponibilidadeAgent.js'
import type { Celebracao } from './disponibilidadeAgent.js'

// ── Fixtures ──────────────────────────────────────────────────────────────────

const celebracoes: Celebracao[] = [
  { id: 'cel-1', data: '2026-05-03', horario: '18:00', tipo_missa: 'Missa das 18h' },
  { id: 'cel-2', data: '2026-05-04', horario: '08:00', tipo_missa: 'Missa das 8h'  },
  { id: 'cel-3', data: '2026-05-10', horario: '10:00', tipo_missa: null             },
]

function mockResposta(payload: object) {
  mockCreate.mockResolvedValueOnce({
    choices: [{ message: { content: JSON.stringify(payload) } }],
  })
}

// ── Testes ────────────────────────────────────────────────────────────────────

describe('disponibilidadeAgent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ------------------------------------------------------------------
  it('"Posso todas" → todas available, confidence high', async () => {
    mockResposta({
      available_celebrations:   ['cel-1', 'cel-2', 'cel-3'],
      unavailable_celebrations: [],
      confidence:               'high',
      raw_interpretation:       'Membro indicou disponibilidade para todas as celebrações.',
    })

    const result = await interpretarDisponibilidade('Posso todas', celebracoes)

    expect(result.available_celebrations).toEqual(['cel-1', 'cel-2', 'cel-3'])
    expect(result.unavailable_celebrations).toEqual([])
    expect(result.confidence).toBe('high')
    expect(mockCreate).toHaveBeenCalledOnce()
  })

  // ------------------------------------------------------------------
  it('"Só a 1" → apenas cel-1 available, restantes unavailable', async () => {
    mockResposta({
      available_celebrations:   ['cel-1'],
      unavailable_celebrations: ['cel-2', 'cel-3'],
      confidence:               'high',
      raw_interpretation:       'Membro indicou disponibilidade apenas para a celebração 1.',
    })

    const result = await interpretarDisponibilidade('Só a 1', celebracoes)

    expect(result.available_celebrations).toEqual(['cel-1'])
    expect(result.unavailable_celebrations).toEqual(['cel-2', 'cel-3'])
    expect(result.confidence).toBe('high')
  })

  // ------------------------------------------------------------------
  it('"Não posso nenhuma" → todas unavailable, confidence high', async () => {
    mockResposta({
      available_celebrations:   [],
      unavailable_celebrations: ['cel-1', 'cel-2', 'cel-3'],
      confidence:               'high',
      raw_interpretation:       'Membro indicou indisponibilidade para todas as celebrações.',
    })

    const result = await interpretarDisponibilidade('Não posso nenhuma', celebracoes)

    expect(result.available_celebrations).toEqual([])
    expect(result.unavailable_celebrations).toEqual(['cel-1', 'cel-2', 'cel-3'])
    expect(result.confidence).toBe('high')
  })

  // ------------------------------------------------------------------
  it('"Posso 1 e 3" → cel-1 e cel-3 available, cel-2 unavailable', async () => {
    mockResposta({
      available_celebrations:   ['cel-1', 'cel-3'],
      unavailable_celebrations: ['cel-2'],
      confidence:               'medium',
      raw_interpretation:       'Membro indicou disponibilidade para as celebrações 1 e 3.',
    })

    const result = await interpretarDisponibilidade('Posso 1 e 3', celebracoes)

    expect(result.available_celebrations).toEqual(['cel-1', 'cel-3'])
    expect(result.unavailable_celebrations).toEqual(['cel-2'])
    expect(result.confidence).toBe('medium')
  })

  // ------------------------------------------------------------------
  it('mensagem incompreensível → confidence low', async () => {
    mockResposta({
      available_celebrations:   [],
      unavailable_celebrations: [],
      confidence:               'low',
      raw_interpretation:       'Mensagem não relacionada à disponibilidade.',
    })

    const result = await interpretarDisponibilidade('ok vlw abs', celebracoes)

    expect(result.confidence).toBe('low')
    expect(result.available_celebrations).toEqual([])
    expect(result.unavailable_celebrations).toEqual([])
  })

  // ------------------------------------------------------------------
  it('IDs inválidos retornados pelo modelo são filtrados', async () => {
    mockResposta({
      available_celebrations:   ['cel-1', 'id-inventado'],
      unavailable_celebrations: ['cel-2', 'outro-id-falso'],
      confidence:               'high',
      raw_interpretation:       'Teste de IDs inválidos.',
    })

    const result = await interpretarDisponibilidade('Posso 1 e 2', celebracoes)

    expect(result.available_celebrations).toEqual(['cel-1'])      // id-inventado filtrado
    expect(result.unavailable_celebrations).toEqual(['cel-2'])    // outro-id-falso filtrado
  })

  // ------------------------------------------------------------------
  it('falha no JSON do modelo → retorna low confidence com arrays vazios', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'não é json válido {{{' } }],
    })

    const result = await interpretarDisponibilidade('qualquer coisa', celebracoes)

    expect(result.confidence).toBe('low')
    expect(result.available_celebrations).toEqual([])
    expect(result.unavailable_celebrations).toEqual([])
    expect(result.raw_interpretation).toContain('Falha ao parsear')
  })

  // ------------------------------------------------------------------
  it('mockCreate é sempre o stub — nenhuma chamada real à OpenAI é feita', () => {
    // Se este teste rodar sem erro de rede, o mock está ativo
    expect(mockCreate).not.toHaveBeenCalled()
  })
})
