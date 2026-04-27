import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildServer } from '../server.js'

process.env.SUPABASE_URL              = 'https://test.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-longa-o-suficiente'
process.env.SUPABASE_JWT_SECRET       = 'test-jwt-secret-para-vitest-com-tamanho-adequado'
process.env.NODE_ENV                  = 'test'

describe('Onboarding — autenticação', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await buildServer()
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('POST /api/onboarding/concluir sem Authorization → 401', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/onboarding/concluir' })
    expect(res.statusCode).toBe(401)
  })

  it('POST /api/onboarding/concluir com token inválido → 401', async () => {
    const res = await app.inject({
      method: 'POST', url: '/api/onboarding/concluir',
      headers: { authorization: 'Bearer token.invalido.aqui' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('rota não existente → 404', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/onboarding/naoexiste' })
    expect(res.statusCode).toBe(404)
  })
})
