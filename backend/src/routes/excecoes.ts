import type { FastifyPluginAsync } from 'fastify'
import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'

const CreateSchema = z
  .object({
    tipo:       z.enum(['dia_semana', 'dia_mes', 'ultimo_dia_semana_mes']),
    dia_semana: z.number().int().min(0).max(6).nullable().optional(),
    dia_mes:    z.number().int().min(1).max(31).nullable().optional(),
    descricao:  z.string().max(200).optional(),
  })
  .superRefine((d, ctx) => {
    if (d.tipo === 'dia_semana' && (d.dia_semana === null || d.dia_semana === undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dia_semana'],
        message: 'dia_semana é obrigatório para o tipo "dia_semana" (0 = domingo, 6 = sábado)',
      })
    }
    if (d.tipo === 'dia_mes' && (d.dia_mes === null || d.dia_mes === undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dia_mes'],
        message: 'dia_mes é obrigatório para o tipo "dia_mes" (1–31)',
      })
    }
    if (d.tipo === 'ultimo_dia_semana_mes' && (d.dia_semana === null || d.dia_semana === undefined)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dia_semana'],
        message: 'dia_semana é obrigatório para o tipo "ultimo_dia_semana_mes" (ex: 4 = última quinta)',
      })
    }
  })

// Verifica que o membro pertence à paróquia do coordenador antes de operar
async function verificarMembro(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  membroId: string,
  paroquiaId: string,
) {
  const { data } = await supabase
    .from('membros')
    .select('id')
    .eq('id', membroId)
    .eq('paroquia_id', paroquiaId)
    .single()
  return !!data
}

const excecoesRoutes: FastifyPluginAsync = async (fastify) => {
  // ── GET /membro/:membroId ─────────────────────────────────────────
  fastify.get(
    '/membro/:membroId',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const { membroId } = request.params as { membroId: string }

      const pertence = await verificarMembro(
        request.supabase, membroId, request.paroquiaId,
      )
      if (!pertence) {
        return reply.status(404).send({ error: 'Membro não encontrado.' })
      }

      const { data, error } = await request.supabase
        .from('excecoes_recorrentes')
        .select('id, tipo, dia_semana, dia_mes, descricao, created_at')
        .eq('membro_id', membroId)
        .order('created_at')

      if (error) throw error
      return data ?? []
    },
  )

  // ── POST /membro/:membroId ────────────────────────────────────────
  fastify.post(
    '/membro/:membroId',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const { membroId } = request.params as { membroId: string }

      const result = CreateSchema.safeParse(request.body)
      if (!result.success) {
        return reply
          .status(400)
          .send({ error: 'Dados inválidos', details: result.error.flatten() })
      }

      const pertence = await verificarMembro(
        request.supabase, membroId, request.paroquiaId,
      )
      if (!pertence) {
        return reply.status(404).send({ error: 'Membro não encontrado.' })
      }

      const { data, error } = await request.supabase
        .from('excecoes_recorrentes')
        .insert({ ...result.data, membro_id: membroId })
        .select('id, tipo, dia_semana, dia_mes, descricao, created_at')
        .single()

      if (error) throw error
      return reply.status(201).send(data)
    },
  )

  // ── DELETE /:id ───────────────────────────────────────────────────
  // Verifica tenant via membro antes de deletar
  fastify.delete(
    '/:id',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string }

      // Busca a exceção e valida tenant em um só round-trip
      const { data: excecao, error: fetchError } = await request.supabase
        .from('excecoes_recorrentes')
        .select('id, membro_id, membros!inner(paroquia_id)')
        .eq('id', id)
        .single()

      if (fetchError?.code === 'PGRST116' || !excecao) {
        return reply.status(404).send({ error: 'Exceção não encontrada.' })
      }
      if (fetchError) throw fetchError

      const paroquiaDoMembro = (excecao.membros as unknown as { paroquia_id: string }).paroquia_id
      if (paroquiaDoMembro !== request.paroquiaId) {
        return reply.status(403).send({ error: 'Acesso negado.' })
      }

      const { error: delError } = await request.supabase
        .from('excecoes_recorrentes')
        .delete()
        .eq('id', id)

      if (delError) throw delError
      return reply.status(204).send()
    },
  )
}

export default excecoesRoutes
