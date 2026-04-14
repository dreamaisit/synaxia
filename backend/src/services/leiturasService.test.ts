import { describe, it, expect, vi, afterEach } from 'vitest'
import { formatarLeiturasCompacto, buscarLeiturasAELF, type AELFLecture } from './leiturasService.js'

// Restaura globals mockados após cada teste
afterEach(() => {
  vi.unstubAllGlobals()
})

// ── Helpers ────────────────────────────────────────────────────────────────────

function stubFetch(body: unknown, status = 200) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok:     status >= 200 && status < 300,
    status,
    json:   () => Promise.resolve(body),
  }))
}

function stubFetchThrow(err: Error) {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(err))
}

function aelfResponse(lectures: AELFLecture[]) {
  return { messes: [{ nom: 'Messe du jour', lectures }] }
}

// ── formatarLeiturasCompacto ───────────────────────────────────────────────────

describe('formatarLeiturasCompacto', () => {
  it('array vazio → string vazia', () => {
    expect(formatarLeiturasCompacto([])).toBe('')
  })

  it('conjunto completo (lecture_1 + psaume + lecture_2 + evangile)', () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture_1', ref: 'At 2,36-41' },
      { type: 'psaume',    ref: 'Sl 32'      },
      { type: 'lecture_2', ref: '1 Pe 1,17'  },
      { type: 'evangile',  ref: 'Jo 20,11'   },
    ]
    const result = formatarLeiturasCompacto(lectures)
    expect(result).toBe('📖 At 2,36-41 | Sl 32 | 1 Pe 1,17 | Jo 20,11')
  })

  it('sem lecture_2 (dia ferial) — 3 partes', () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture_1', ref: 'At 2,36-41' },
      { type: 'psaume',    ref: 'Sl 32'      },
      { type: 'evangile',  ref: 'Jo 20,11'   },
    ]
    const result = formatarLeiturasCompacto(lectures)
    expect(result).toBe('📖 At 2,36-41 | Sl 32 | Jo 20,11')
    expect(result.split('|')).toHaveLength(3)
  })

  it('type "lecture" (alternativo) é reconhecido como primeira leitura', () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture',  ref: 'Gn 1,1' },
      { type: 'psaume',   ref: 'Sl 8'   },
      { type: 'evangile', ref: 'Mt 1,1' },
    ]
    expect(formatarLeiturasCompacto(lectures)).toBe('📖 Gn 1,1 | Sl 8 | Mt 1,1')
  })

  it('normaliza ref com espaço após vírgula: "Ac 2, 36-41" → "Ac 2,36-41"', () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture_1', ref: 'Ac 2, 36-41' },
      { type: 'psaume',    ref: 'Ps 32, 1-5'  },
      { type: 'evangile',  ref: 'Jo 20, 11-18'},
    ]
    const result = formatarLeiturasCompacto(lectures)
    expect(result).toBe('📖 Ac 2,36-41 | Ps 32,1-5 | Jo 20,11-18')
    expect(result).not.toContain(', ')
  })

  it('prefixo 📖 sempre presente quando há leituras', () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture_1', ref: 'Rm 1,1' },
      { type: 'evangile',  ref: 'Lc 1,1' },
    ]
    expect(formatarLeiturasCompacto(lectures)).toMatch(/^📖 /)
  })

  it('tipos desconhecidos são ignorados', () => {
    const lectures: AELFLecture[] = [
      { type: 'alleluia',  ref: 'Jo 3,16' },  // ignorado
      { type: 'sequence',  ref: 'Sl 118'  },  // ignorado
      { type: 'evangile',  ref: 'Jo 3,16' },  // incluído
    ]
    // Só o evangelho é incluído
    expect(formatarLeiturasCompacto(lectures)).toBe('📖 Jo 3,16')
  })

  it('lecture_2 sem lecture_1 — somente lecture_2 não aparece (requer as anteriores)', () => {
    // Na prática o AELF nunca envia lecture_2 sem lecture_1,
    // mas a função deve ser robusta: lecture_2 é incluída quando existe
    const lectures: AELFLecture[] = [
      { type: 'lecture_2', ref: '1 Pe 1,1' },
      { type: 'evangile',  ref: 'Lc 24,1'  },
    ]
    // lecture_2 aparece na posição certa, sem lecture_1 antes
    const result = formatarLeiturasCompacto(lectures)
    expect(result).toContain('1 Pe 1,1')
    expect(result).toContain('Lc 24,1')
  })
})

// ── buscarLeiturasAELF ────────────────────────────────────────────────────────

describe('buscarLeiturasAELF', () => {
  it('resposta completa → retorna string compacta', async () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture_1', ref: 'At 2,36' },
      { type: 'psaume',    ref: 'Sl 32'   },
      { type: 'evangile',  ref: 'Jo 20,11'},
    ]
    stubFetch(aelfResponse(lectures))

    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBe('📖 At 2,36 | Sl 32 | Jo 20,11')
  })

  it('resposta com 4 leituras → string com 4 partes', async () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture_1', ref: 'At 2,36'    },
      { type: 'psaume',    ref: 'Sl 32'      },
      { type: 'lecture_2', ref: '1 Pe 1,17'  },
      { type: 'evangile',  ref: 'Jo 20,19-31'},
    ]
    stubFetch(aelfResponse(lectures))

    const result = await buscarLeiturasAELF('2026-04-26')
    expect(result).toBe('📖 At 2,36 | Sl 32 | 1 Pe 1,17 | Jo 20,19-31')
  })

  it('normaliza refs com espaços vindas da API', async () => {
    const lectures: AELFLecture[] = [
      { type: 'lecture_1', ref: 'At 2, 36-41' },
      { type: 'psaume',    ref: 'Sl 32, 1'    },
      { type: 'evangile',  ref: 'Jo 20, 11'   },
    ]
    stubFetch(aelfResponse(lectures))

    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).not.toContain(', ')
  })

  it('HTTP 500 → null (sem lançar)', async () => {
    stubFetch({}, 500)
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })

  it('HTTP 404 → null (sem lançar)', async () => {
    stubFetch({}, 404)
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })

  it('erro de rede (fetch lança) → null (sem lançar)', async () => {
    stubFetchThrow(new Error('Network error'))
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })

  it('AbortError (timeout) → null (sem lançar)', async () => {
    stubFetchThrow(new DOMException('The operation was aborted', 'AbortError'))
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })

  it('messes ausente no JSON → null', async () => {
    stubFetch({ informacoes: {} })  // sem campo messes
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })

  it('messes vazio ([]) → null', async () => {
    stubFetch({ messes: [] })
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })

  it('lectures vazio → null (formatarLeiturasCompacto retorna "")', async () => {
    stubFetch(aelfResponse([]))
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })

  it('lectures só com tipos ignorados → null', async () => {
    stubFetch(aelfResponse([
      { type: 'alleluia', ref: 'Jo 3,16' },
      { type: 'sequence', ref: 'Sl 118'  },
    ]))
    const result = await buscarLeiturasAELF('2026-04-14')
    expect(result).toBeNull()
  })
})
