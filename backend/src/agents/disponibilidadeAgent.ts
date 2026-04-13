import OpenAI from 'openai'

export type Celebracao = {
  id:         string
  data:       string        // YYYY-MM-DD
  horario:    string        // HH:MM
  tipo_missa: string | null
}

export type AgentResult = {
  available_celebrations:   string[]             // IDs das celebrações disponíveis
  unavailable_celebrations: string[]             // IDs das celebrações indisponíveis
  confidence:               'high' | 'medium' | 'low'
  raw_interpretation:       string               // explicação textual do modelo
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatarCelebracaoParaPrompt(cel: Celebracao, index: number): string {
  const [ano, mes, dia] = cel.data.split('-').map(Number)
  const date = new Date(ano, mes - 1, dia)
  const diasSemana = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
  const diaSemana = diasSemana[date.getDay()]
  const [hora] = cel.horario.split(':')
  const diaFmt = String(dia).padStart(2, '0')
  const mesFmt = String(mes).padStart(2, '0')
  const tipo = cel.tipo_missa ? ` — ${cel.tipo_missa}` : ''
  return `${index + 1}. ID="${cel.id}" → ${diaSemana} ${hora}h (${diaFmt}/${mesFmt})${tipo}`
}

// ── Agente ────────────────────────────────────────────────────────────────────

export async function interpretarDisponibilidade(
  mensagem: string,
  celebracoes: Celebracao[],
): Promise<AgentResult> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

  const listaFormatada = celebracoes
    .map((c, i) => formatarCelebracaoParaPrompt(c, i))
    .join('\n')

  const systemPrompt = `Você é um assistente de gestão de escalas pastorais.
Sua tarefa é interpretar mensagens de membros de ministérios respondendo
sobre sua disponibilidade para celebrações litúrgicas.

Celebrações disponíveis para o ciclo:
${listaFormatada}

Regras de interpretação:
- "Posso todas", "Todas", "Sim", "Posso todas as datas" → disponível para TODAS
- "Não posso nenhuma", "Nenhuma", "Não", "Impossível" → indisponível para TODAS
- "Só a 1", "Apenas a primeira", "Somente número 1" → disponível apenas para celebração 1
- "Posso 1 e 3", "1 e 3", "Primeira e terceira" → disponível para celebrações 1 e 3
- Referências a dias/datas devem ser cruzadas com a lista acima
- Se a mensagem for ambígua ou não relacionada, use confidence: "low"

Responda APENAS com JSON válido no formato:
{
  "available_celebrations": ["id_uuid_aqui"],
  "unavailable_celebrations": ["id_uuid_aqui"],
  "confidence": "high" | "medium" | "low",
  "raw_interpretation": "explicação breve do que foi interpretado"
}

IMPORTANTE: Use os IDs exatos fornecidos na lista (campo ID="...").
Celebrações não mencionadas devem aparecer em unavailable_celebrations
se o membro indicar disponibilidade parcial, ou não aparecer se não for possível determinar.`

  const userPrompt = `Mensagem do membro: "${mensagem}"`

  const response = await client.chat.completions.create({
    model:           'gpt-4o-mini',
    response_format: { type: 'json_object' },
    temperature:     0,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: userPrompt },
    ],
  })

  const raw = response.choices[0]?.message?.content ?? '{}'

  let parsed: Partial<AgentResult>
  try {
    parsed = JSON.parse(raw) as Partial<AgentResult>
  } catch {
    return {
      available_celebrations:   [],
      unavailable_celebrations: [],
      confidence:               'low',
      raw_interpretation:       'Falha ao parsear resposta do modelo.',
    }
  }

  // Valida e filtra apenas IDs que existem na lista de celebrações
  const validIds = new Set(celebracoes.map((c) => c.id))
  const available   = (parsed.available_celebrations   ?? []).filter((id) => validIds.has(id))
  const unavailable = (parsed.unavailable_celebrations ?? []).filter((id) => validIds.has(id))

  return {
    available_celebrations:   available,
    unavailable_celebrations: unavailable,
    confidence:               (['high', 'medium', 'low'] as const).includes(parsed.confidence as 'high' | 'medium' | 'low')
      ? (parsed.confidence as 'high' | 'medium' | 'low')
      : 'low',
    raw_interpretation: parsed.raw_interpretation ?? '',
  }
}
