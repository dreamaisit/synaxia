import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildServer } from '../server.js'

// Variáveis de ambiente mínimas para o servidor subir em modo teste
// (sem conexão real com Supabase ou banco)
process.env.SUPABASE_URL            = 'https://test.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-longa-o-suficiente'
process.env.SUPABASE_JWT_SECRET     = 'test-jwt-secret-para-vitest-com-tamanho-adequado'
process.env.NODE_ENV                = 'test'

describe('Backend — rotas base', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await buildServer()
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  // ------------------------------------------------------------------
  it('GET /health → 200', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ status: 'ok' })
  })

  // ------------------------------------------------------------------
  it('GET /api/membros sem Authorization → 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/membros' })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('GET /api/membros com token malformado → 401', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/membros',
      headers: { authorization: 'Bearer token.invalido.aqui' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('GET /api/escalas sem Authorization → 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/escalas' })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('GET /api/ministerios sem Authorization → 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/ministerios' })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /webhooks/whatsapp → 200 (rota pública)', async () => {
    const res = await app.inject({ method: 'POST', url: '/webhooks/whatsapp' })
    expect(res.statusCode).toBe(200)
    expect(res.json()).toEqual({ ok: true })
  })

  // ------------------------------------------------------------------
  it('GET /api/dashboard sem Authorization → 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/dashboard' })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('GET /api/dashboard com token malformado → 401', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/dashboard',
      headers: { authorization: 'Bearer token.invalido.aqui' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /api/ministerios sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/ministerios',
      payload: { nome: 'Teste', tipo: 'coral' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /api/ministerios com token malformado → 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/ministerios',
      headers: { authorization: 'Bearer token.invalido.aqui' },
      payload: { nome: 'Teste', tipo: 'coral' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /api/membros sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/membros',
      payload: { nome: 'Maria', whatsapp: '5511999999999' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /api/membros com token malformado → 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/membros',
      headers: { authorization: 'Bearer token.invalido.aqui' },
      payload: { nome: 'Maria', whatsapp: '5511999999999' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /api/excecoes/membro/qualquer-id sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/excecoes/membro/00000000-0000-0000-0000-000000000000',
      payload: { tipo: 'dia_semana_fixo', dia_semana: 2 },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /api/ciclos sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/ciclos',
      payload: { nome: 'Ciclo Teste' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('POST /api/ciclos/:id/coleta sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/ciclos/00000000-0000-0000-0000-000000000000/coleta',
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('PATCH /api/ciclos/:id sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/ciclos/00000000-0000-0000-0000-000000000000',
      payload: { status: 'fechado' },
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('PATCH /api/escalas/:id/confirmar sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/escalas/00000000-0000-0000-0000-000000000000/confirmar',
    })
    expect(res.statusCode).toBe(401)
  })

  // ------------------------------------------------------------------
  it('PATCH /api/escalas/:id/membro sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/api/escalas/00000000-0000-0000-0000-000000000000/membro',
      payload: { membro_id: '00000000-0000-0000-0000-000000000001' },
    })
    expect(res.statusCode).toBe(401)
  })
})
