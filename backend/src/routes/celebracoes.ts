import type { FastifyPluginAsync } from 'fastify'
import type { SupabaseClient } from '@supabase/supabase-js'
import { buscarLeiturasAELF } from '../services/leiturasService.js'

// ── Helper de verificação de tenant ───────────────────────────────────────────

/**
 * Busca uma celebração pelo id e verifica que pertence à paróquia autenticada.
 * Cadeia: celebracoes → ciclos!inner → ministerios!inner(paroquia_id)
 */
async function buscarCelebracaoVerificada(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase:      SupabaseClient<any>,
  celebracaoId:  string,
  paroquiaId:    string,
) {
  const { data } = await supabase
    .from('celebracoes')
    .select('id, data, ciclos!inner(ministerios!inner(paroquia_id))')
    .eq('id', celebracaoId)
    .single()

  if (!data) return null

  const ciclo = data.ciclos as unknown as { ministerios: { paroquia_id: string } }
  if (ciclo.ministerios.paroquia_id !== paroquiaId) return null

  return data as { id: string; data: string }
}

// ── Rotas ─────────────────────────────────────────────────────────────────────

const celebracoesRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    if (!body) { done(null, {}); return }
    try { done(null, JSON.parse(body as string)) }
    catch { done(new Error('JSON inválido')) }
  })

  // ── POST /:id/atualizar-leituras ──────────────────────────────────────────
  // Força a busca na API AELF e grava o resultado em celebracoes.leituras_liturgicas.
  fastify.post('/:id/atualizar-leituras', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const cel = await buscarCelebracaoVerificada(request.supabase, id, request.paroquiaId)
    if (!cel) return reply.status(404).send({ error: 'Celebração não encontrada.' })

    const leituras = await buscarLeiturasAELF(cel.data)

    if (leituras) {
      await request.supabase
        .from('celebracoes')
        .update({ leituras_liturgicas: leituras })
        .eq('id', id)

      console.log(`[leituras] ${cel.data}: ${leituras}`)
    }

    return { leituras }
  })
}

export default celebracoesRoutes
