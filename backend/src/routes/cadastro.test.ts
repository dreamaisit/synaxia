import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildServer } from '../server.js'

process.env.SUPABASE_URL              = 'https://test.supabase.co'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-longa-o-suficiente'
process.env.SUPABASE_JWT_SECRET       = 'test-jwt-secret-para-vitest-com-tamanho-adequado'
process.env.NODE_ENV                  = 'test'

describe('Cadastro — rota pública /api/auth/cadastro', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await buildServer()
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
  })

  it('POST /api/auth/cadastro sem body → 400', async () => {
    const res = await app.inject({ method: 'POST', url: '/api/auth/cadastro' })
    expect(res.statusCode).toBe(400)
  })

  it('POST /api/auth/cadastro com email inválido → 400', async () => {
    const res = await app.inject({
      method: 'POST', url: '/api/auth/cadastro',
      payload: { nome: 'Padre Teste', email: 'nao-e-email', senha: 'minhasenha123' },
    })
    expect(res.statusCode).toBe(400)
  })

  it('POST /api/auth/cadastro com senha curta → 400', async () => {
    const res = await app.inject({
      method: 'POST', url: '/api/auth/cadastro',
      payload: { nome: 'Padre Teste', email: 'padre@paroquia.com', senha: '123' },
    })
    expect(res.statusCode).toBe(400)
  })

  it('POST /api/auth/cadastro sem nome → 400', async () => {
    const res = await app.inject({
      method: 'POST', url: '/api/auth/cadastro',
      payload: { nome: '', email: 'padre@paroquia.com', senha: 'minhasenha123' },
    })
    expect(res.statusCode).toBe(400)
  })

  it('POST /api/paroquias sem Authorization → 401', async () => {
    const res = await app.inject({
      method: 'POST', url: '/api/paroquias',
      payload: { nome: 'Paróquia Teste' },
    })
    expect(res.statusCode).toBe(401)
  })

  it('POST /api/paroquias com token inválido → 401', async () => {
    const res = await app.inject({
      method: 'POST', url: '/api/paroquias',
      headers: { authorization: 'Bearer token.invalido.aqui' },
      payload: { nome: 'Paróquia Teste' },
    })
    expect(res.statusCode).toBe(401)
  })
})
