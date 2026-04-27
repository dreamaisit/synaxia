import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildServer } from '../server.js'

process.env.SUPABASE_URL              = 'https://test.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-longa-o-suficiente'
process.env.SUPABASE_JWT_SECRET       = 'test-jwt-secret-para-vitest-com-tamanho-adequado'
process.env.NODE_ENV                  = 'test'

describe('Paróquias + Horários de Missa — autenticação', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await buildServer()
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('PATCH /api/paroquias sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'PATCH', url: '/api/paroquias',
      payload: { nome: 'Nova Paróquia' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('PATCH /api/paroquias com token inválido → 401', async () => {
    const res = await app.inject({
      method: 'PATCH', url: '/api/paroquias',
      headers: { authorization: 'Bearer token.invalido.aqui' },
      payload: { nome: 'Nova Paróquia' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('GET /api/horarios-missa sem Authorization → 401', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/horarios-missa' })
    expect(res.statusCode).toBe(401)
  })

  it('GET /api/horarios-missa com token inválido → 401', async () => {
    const res = await app.inject({
      method: 'GET', url: '/api/horarios-missa',
      headers: { authorization: 'Bearer token.invalido.aqui' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('POST /api/horarios-missa sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'POST', url: '/api/horarios-missa',
      payload: { dia_semana: 0, horario: '18:00' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('DELETE /api/horarios-missa/:id sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'DELETE',
      url: '/api/horarios-missa/00000000-0000-0000-0000-000000000000',
    })
    expect(res.statusCode).toBe(401)
  })
})
