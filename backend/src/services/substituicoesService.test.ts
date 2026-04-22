import { describe, it, expect } from 'vitest'
import {
  detectarIntencaoSubstituto,
  formatarMensagemPedidoSubstituicao,
} from './substituicoesService.js'

// ── detectarIntencaoSubstituto ────────────────────────────────────────────────

describe('detectarIntencaoSubstituto', () => {
  // ── aceitar ────────────────────────────────────────────────────────────────

  it('"sim" → aceitar', () => {
    expect(detectarIntencaoSubstituto('sim')).toBe('aceitar')
  })

  it('"Sim" (capitalizado) → aceitar', () => {
    expect(detectarIntencaoSubstituto('Sim')).toBe('aceitar')
  })

  it('"SIM" (maiúsculo) → aceitar', () => {
    expect(detectarIntencaoSubstituto('SIM')).toBe('aceitar')
  })

  it('"aceito" → aceitar', () => {
    expect(detectarIntencaoSubstituto('aceito')).toBe('aceitar')
  })

  it('"Aceito!" (com pontuação) → aceitar', () => {
    expect(detectarIntencaoSubstituto('Aceito!')).toBe('aceitar')
  })

  it('"topo" → aceitar', () => {
    expect(detectarIntencaoSubstituto('topo')).toBe('aceitar')
  })

  it('"Topo sim!" → aceitar', () => {
    expect(detectarIntencaoSubstituto('Topo sim!')).toBe('aceitar')
  })

  it('"pode ser" → aceitar', () => {
    expect(detectarIntencaoSubstituto('pode ser')).toBe('aceitar')
  })

  it('"Pode ser sim" → aceitar', () => {
    expect(detectarIntencaoSubstituto('Pode ser sim')).toBe('aceitar')
  })

  it('"claro" → aceitar', () => {
    expect(detectarIntencaoSubstituto('claro')).toBe('aceitar')
  })

  it('"Claro que sim!" → aceitar', () => {
    expect(detectarIntencaoSubstituto('Claro que sim!')).toBe('aceitar')
  })

  it('"ok" (exato) → aceitar', () => {
    expect(detectarIntencaoSubstituto('ok')).toBe('aceitar')
  })

  it('"ok pode ser" (começa com ok) → aceitar', () => {
    expect(detectarIntencaoSubstituto('ok pode ser')).toBe('aceitar')
  })

  it('"OK" (maiúsculo) → aceitar', () => {
    expect(detectarIntencaoSubstituto('OK')).toBe('aceitar')
  })

  // ── recusar ────────────────────────────────────────────────────────────────

  it('"não" (exato com acento) → recusar', () => {
    expect(detectarIntencaoSubstituto('não')).toBe('recusar')
  })

  it('"Não" (capitalizado) → recusar', () => {
    expect(detectarIntencaoSubstituto('Não')).toBe('recusar')
  })

  it('"NÃO" (maiúsculo) → recusar', () => {
    expect(detectarIntencaoSubstituto('NÃO')).toBe('recusar')
  })

  it('"nao" (sem acento) → recusar', () => {
    expect(detectarIntencaoSubstituto('nao')).toBe('recusar')
  })

  it('"não posso" → recusar', () => {
    expect(detectarIntencaoSubstituto('não posso')).toBe('recusar')
  })

  it('"Não posso ir nesse dia" → recusar', () => {
    expect(detectarIntencaoSubstituto('Não posso ir nesse dia')).toBe('recusar')
  })

  it('"nao posso" (sem acento) → recusar', () => {
    expect(detectarIntencaoSubstituto('nao posso')).toBe('recusar')
  })

  it('"recuso" → recusar', () => {
    expect(detectarIntencaoSubstituto('recuso')).toBe('recusar')
  })

  it('"Recuso, não posso" → recusar', () => {
    expect(detectarIntencaoSubstituto('Recuso, não posso')).toBe('recusar')
  })

  it('"não consigo" → recusar', () => {
    expect(detectarIntencaoSubstituto('não consigo')).toBe('recusar')
  })

  it('"Não consigo comparecer" → recusar', () => {
    expect(detectarIntencaoSubstituto('Não consigo comparecer')).toBe('recusar')
  })

  it('"nao consigo" (sem acento) → recusar', () => {
    expect(detectarIntencaoSubstituto('nao consigo')).toBe('recusar')
  })

  // ── desconhecido ───────────────────────────────────────────────────────────

  it('"talvez" → desconhecido', () => {
    expect(detectarIntencaoSubstituto('talvez')).toBe('desconhecido')
  })

  it('"quem sabe" → desconhecido', () => {
    expect(detectarIntencaoSubstituto('quem sabe')).toBe('desconhecido')
  })

  it('"deixa eu ver" → desconhecido', () => {
    expect(detectarIntencaoSubstituto('deixa eu ver')).toBe('desconhecido')
  })

  it('string vazia → desconhecido', () => {
    expect(detectarIntencaoSubstituto('')).toBe('desconhecido')
  })

  it('"não sei" (não é "não posso" nem "não consigo") → desconhecido', () => {
    expect(detectarIntencaoSubstituto('não sei')).toBe('desconhecido')
  })

  it('"okk" (não é "ok" exato nem começa com "ok ") → desconhecido', () => {
    expect(detectarIntencaoSubstituto('okk')).toBe('desconhecido')
  })

  it('"Oi tudo bem?" → desconhecido', () => {
    expect(detectarIntencaoSubstituto('Oi tudo bem?')).toBe('desconhecido')
  })
})

// ── formatarMensagemPedidoSubstituicao ────────────────────────────────────────

describe('formatarMensagemPedidoSubstituicao', () => {
  it('inclui saudação com nome do candidato', () => {
    const msg = formatarMensagemPedidoSubstituicao('Maria', 'João', 'Leitores', '25/05 às 9h')
    expect(msg).toContain('Olá, Maria!')
  })

  it('inclui nome do membro original em negrito', () => {
    const msg = formatarMensagemPedidoSubstituicao('Maria', 'João', 'Leitores', '25/05 às 9h')
    expect(msg).toContain('*João*')
  })

  it('inclui nome do ministério em negrito', () => {
    const msg = formatarMensagemPedidoSubstituicao('Maria', 'João', 'Leitores', '25/05 às 9h')
    expect(msg).toContain('*Leitores*')
  })

  it('inclui data/hora em negrito', () => {
    const msg = formatarMensagemPedidoSubstituicao('Maria', 'João', 'Leitores', '25/05 às 9h')
    expect(msg).toContain('*25/05 às 9h*')
  })

  it('pede resposta "Sim" ou "Não"', () => {
    const msg = formatarMensagemPedidoSubstituicao('Maria', 'João', 'Leitores', '25/05 às 9h')
    expect(msg).toContain('Sim')
    expect(msg).toContain('Não')
  })

  it('inclui emoji 🙏', () => {
    const msg = formatarMensagemPedidoSubstituicao('Maria', 'João', 'Leitores', '25/05 às 9h')
    expect(msg).toContain('🙏')
  })

  it('menciona "substituir"', () => {
    const msg = formatarMensagemPedidoSubstituicao('Ana', 'Pedro', 'Coral', '01/06 às 19h')
    expect(msg).toContain('substituir')
  })

  it('funciona com nomes e ministérios diferentes', () => {
    const msg = formatarMensagemPedidoSubstituicao('Carlos', 'Lucia', 'Ministério da Música', '12/07 às 10h30')
    expect(msg).toContain('Carlos')
    expect(msg).toContain('Lucia')
    expect(msg).toContain('Ministério da Música')
    expect(msg).toContain('12/07 às 10h30')
  })
})
