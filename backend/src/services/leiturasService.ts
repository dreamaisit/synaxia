// ── Tipos da API AELF ─────────────────────────────────────────────────────────

export type AELFLecture = {
  type:   string   // 'lecture_1' | 'lecture' | 'psaume' | 'lecture_2' | 'evangile' | ...
  ref:    string   // ex: "At 2, 36-41"
  titre?: string
}

type AELFMesse = {
  nom:      string
  lectures: AELFLecture[]
}

type AELFResponse = {
  messes?: AELFMesse[]
}

// ── Funções puras ─────────────────────────────────────────────────────────────

/**
 * Normaliza uma referência bíblica removendo espaços após vírgulas.
 * Ex: "Ac 2, 36-41" → "Ac 2,36-41"
 */
function normalizarRef(ref: string): string {
  return ref.replace(/,\s+/g, ',').trim()
}

/**
 * Formata um array de leituras AELF no formato compacto para WhatsApp e portal.
 *
 * Ordem: primeira leitura → salmo → segunda leitura (opcional) → evangelho
 * Formato: "📖 At 2,36 | Sl 32 | Jo 20,11"
 *
 * Retorna '' se nenhuma leitura reconhecida for encontrada.
 */
export function formatarLeiturasCompacto(lectures: AELFLecture[]): string {
  if (!lectures || lectures.length === 0) return ''

  // 'lecture' é o type alternativo da primeira leitura em algumas datas
  const leitura1 = lectures.find((l) => l.type === 'lecture_1' || l.type === 'lecture')
  const salmo    = lectures.find((l) => l.type === 'psaume')
  const leitura2 = lectures.find((l) => l.type === 'lecture_2')
  const evangelho = lectures.find((l) => l.type === 'evangile')

  const partes: string[] = []
  if (leitura1?.ref) partes.push(normalizarRef(leitura1.ref))
  if (salmo?.ref)    partes.push(normalizarRef(salmo.ref))
  if (leitura2?.ref) partes.push(normalizarRef(leitura2.ref))
  if (evangelho?.ref) partes.push(normalizarRef(evangelho.ref))

  if (partes.length === 0) return ''

  return `📖 ${partes.join(' | ')}`
}

// ── Serviço com rede ──────────────────────────────────────────────────────────

/**
 * Busca leituras litúrgicas para uma data na API AELF (região PT).
 *
 * Nunca lança exceção — retorna null em caso de:
 *   - Erro de rede ou timeout (5s)
 *   - Resposta HTTP não-2xx
 *   - JSON inválido ou estrutura inesperada
 *   - Nenhuma leitura extraída
 */
export async function buscarLeiturasAELF(data: string): Promise<string | null> {
  const url        = `https://api.aelf.org/v1/messes/${data}/PT`
  const controller = new AbortController()
  const timeout    = setTimeout(() => controller.abort(), 5_000)

  try {
    const res = await fetch(url, { signal: controller.signal })
    clearTimeout(timeout)

    if (!res.ok) {
      console.warn(`[leituras] AELF retornou HTTP ${res.status} para ${data}`)
      return null
    }

    const json = await res.json() as AELFResponse
    const lectures = json.messes?.[0]?.lectures

    if (!lectures || lectures.length === 0) {
      console.warn(`[leituras] AELF sem leituras para ${data}`)
      return null
    }

    const compacto = formatarLeiturasCompacto(lectures)
    return compacto || null

  } catch (err) {
    clearTimeout(timeout)
    const motivo = err instanceof Error ? err.message : String(err)
    console.warn(`[leituras] Erro ao buscar AELF para ${data}: ${motivo}`)
    return null
  }
}
