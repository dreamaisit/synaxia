import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

// Número WhatsApp: apenas dígitos, 10–15 caracteres (DDI + DDD + número)
const whatsappRegex = /^\d{10,15}$/

const CreateSchema = z.object({
  nome:           z.string().min(1, 'Nome é obrigatório').max(100),
  whatsapp:       z.string().regex(whatsappRegex, 'WhatsApp deve conter 10–15 dígitos sem espaços ou símbolos'),
  email:          z.string().email('E-mail inválido').nullable().optional(),
  ministerio_ids: z.array(z.string().uuid()).optional().default([]),
})

const UpdateSchema = z
  .object({
    nome:           z.string().min(1).max(100).optional(),
    whatsapp:       z.string().regex(whatsappRegex).optional(),
    email:          z.string().email().nullable().optional(),
    ativo:          z.boolean().optional(),
    ministerio_ids: z.array(z.string().uuid()).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  })

const membrosRoutes: FastifyPluginAsync = async (fastify) => {
  // ── GET / ─────────────────────────────────────────────────────────
  // Lista membros da paróquia. Filtros: ?ativo=true|false &ministerio_id=uuid
  fastify.get('/', { preHandler: [fastify.authenticate] }, async (request) => {
    const { ativo, ministerio_id } = request.query as {
      ativo?: string
      ministerio_id?: string
    }

    const SELECT = 'id, nome, whatsapp, email, ativo, created_at, membro_ministerio(ministerios(id, nome, tipo))'

    // Se filtrado por ministério, busca via junction table
    if (ministerio_id) {
      const { data: junc, error: jError } = await request.supabase
        .from('membro_ministerio')
        .select('membro_id')
        .eq('ministerio_id', ministerio_id)

      if (jError) throw jError

      const ids = (junc ?? []).map((j) => j.membro_id)
      if (ids.length === 0) return []

      let query = request.supabase
        .from('membros')
        .select(SELECT)
        .eq('paroquia_id', request.paroquiaId)
        .in('id', ids)
        .order('nome')

      if (ativo === 'true')  query = query.eq('ativo', true)
      if (ativo === 'false') query = query.eq('ativo', false)

      const { data, error } = await query
      if (error) throw error
      return (data ?? []).map(({ membro_ministerio, ...m }) => ({
        ...m,
        ministerios: (membro_ministerio ?? []).map((mm) => mm.ministerios).filter(Boolean),
      }))
    }

    // Sem filtro de ministério
    let query = request.supabase
      .from('membros')
      .select(SELECT)
      .eq('paroquia_id', request.paroquiaId)
      .order('nome')

    if (ativo === 'true')  query = query.eq('ativo', true)
    if (ativo === 'false') query = query.eq('ativo', false)

    const { data, error } = await query
    if (error) throw error
    return (data ?? []).map(({ membro_ministerio, ...m }) => ({
      ...m,
      ministerios: (membro_ministerio ?? []).map((mm) => mm.ministerios).filter(Boolean),
    }))
  })

  // ── POST / ────────────────────────────────────────────────────────
  // Cria membro e vincula aos ministérios informados
  fastify.post('/', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const result = CreateSchema.safeParse(request.body)
    if (!result.success) {
      return reply
        .status(400)
        .send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { ministerio_ids, ...membroData } = result.data

    // Cria o membro
    const { data: membro, error: mError } = await request.supabase
      .from('membros')
      .insert({ ...membroData, paroquia_id: request.paroquiaId })
      .select('id, nome, whatsapp, email, ativo, created_at')
      .single()

    if (mError) {
      if (mError.code === '23505') {
        return reply
          .status(409)
          .send({ error: 'Já existe um membro com esse número WhatsApp nesta paróquia.' })
      }
      throw mError
    }

    // Vincula aos ministérios (ignora ids inválidos silenciosamente)
    if (ministerio_ids.length > 0) {
      const vinculos = ministerio_ids.map((ministerio_id) => ({
        membro_id: membro!.id,
        ministerio_id,
      }))
      const { error: vError } = await request.supabase
        .from('membro_ministerio')
        .insert(vinculos)
      if (vError) throw vError
    }

    return reply.status(201).send(membro)
  })

  // ── GET /:id ──────────────────────────────────────────────────────
  // Detalhe do membro com ministérios vinculados e exceções recorrentes
  fastify.get('/:id', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    // Desestruturação evita problema de narrowing de tipo do Supabase
    // com .single() — o TypeScript não consegue estreitar corretamente
    // o tipo de `membroRes.error` dentro de condicionais aninhadas
    const { data: membro, error: membroError } = await request.supabase
      .from('membros')
      .select('id, nome, whatsapp, email, ativo, created_at')
      .eq('id', id)
      .eq('paroquia_id', request.paroquiaId)
      .single()

    if (!membro) {
      if (membroError?.code === 'PGRST116') {
        return reply.status(404).send({ error: 'Membro não encontrado.' })
      }
      throw membroError ?? new Error('Erro ao buscar membro')
    }

    const [ministeriosRes, excecoesRes] = await Promise.all([
      request.supabase
        .from('membro_ministerio')
        .select('ministerio_id, entrou_em, ministerios(id, nome, tipo)')
        .eq('membro_id', id),

      request.supabase
        .from('excecoes_recorrentes')
        .select('id, tipo, dia_semana, dia_mes, descricao, created_at')
        .eq('membro_id', id)
        .order('created_at'),
    ])

    return {
      ...membro,
      ministerios: (ministeriosRes.data ?? []).map((m) => m.ministerios),
      excecoes:    excecoesRes.data ?? [],
    }
  })

  // ── PATCH /:id ────────────────────────────────────────────────────
  // Edita dados ou desativa (ativo: false)
  fastify.patch('/:id', { preHandler: [fastify.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const result = UpdateSchema.safeParse(request.body)
    if (!result.success) {
      return reply
        .status(400)
        .send({ error: 'Dados inválidos', details: result.error.flatten() })
    }

    const { ministerio_ids, ...membroData } = result.data

    // Atualiza dados do membro (se há campos além de ministerio_ids)
    let membro: { id: string; nome: string; whatsapp: string; email: string | null; ativo: boolean; created_at: string } | null = null

    if (Object.keys(membroData).length > 0) {
      const { data, error } = await request.supabase
        .from('membros')
        .update(membroData)
        .eq('id', id)
        .eq('paroquia_id', request.paroquiaId)
        .select('id, nome, whatsapp, email, ativo, created_at')
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          return reply.status(404).send({ error: 'Membro não encontrado.' })
        }
        if (error.code === '23505') {
          return reply
            .status(409)
            .send({ error: 'Já existe um membro com esse número WhatsApp nesta paróquia.' })
        }
        throw error
      }

      membro = data
    } else {
      // Só ministerio_ids enviado — busca dados atuais para retornar
      const { data, error } = await request.supabase
        .from('membros')
        .select('id, nome, whatsapp, email, ativo, created_at')
        .eq('id', id)
        .eq('paroquia_id', request.paroquiaId)
        .single()

      if (error?.code === 'PGRST116') {
        return reply.status(404).send({ error: 'Membro não encontrado.' })
      }
      if (error) throw error
      membro = data
    }

    // Sincroniza vínculos de ministério (smart diff — preserva entrou_em existentes)
    if (ministerio_ids !== undefined) {
      const { data: currentLinks } = await request.supabase
        .from('membro_ministerio')
        .select('ministerio_id')
        .eq('membro_id', id)

      const currentIds = new Set((currentLinks ?? []).map((l: { ministerio_id: string }) => l.ministerio_id))
      const newIds     = new Set(ministerio_ids)

      const toAdd    = ministerio_ids.filter((mid) => !currentIds.has(mid))
      const toRemove = [...currentIds].filter((mid) => !newIds.has(mid))

      if (toRemove.length > 0) {
        const { error: delErr } = await request.supabase
          .from('membro_ministerio')
          .delete()
          .eq('membro_id', id)
          .in('ministerio_id', toRemove)
        if (delErr) throw delErr
      }

      if (toAdd.length > 0) {
        const { error: insErr } = await request.supabase
          .from('membro_ministerio')
          .insert(toAdd.map((mid) => ({ membro_id: id, ministerio_id: mid })))
        if (insErr) throw insErr
      }
    }

    return membro
  })
}

export default membrosRoutes
