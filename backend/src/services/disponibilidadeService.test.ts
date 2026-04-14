import { describe, it, expect } from 'vitest'
import {
  detectarIntencaoConfirmacao,
  formatarMensagemOrientacao,
} from './disponibilidadeService.js'

// ── detectarIntencaoConfirmacao ───────────────────────────────────────────────

describe('detectarIntencaoConfirmacao', () => {
  // ── Ramificação: 'confirmar' ────────────────────────────────────────────────

  it('"Confirmo" → confirmar', () => {
    expect(detectarIntencaoConfirmacao('Confirmo')).toBe('confirmar')
  })

  it('"confirmo" (minúsculo) → confirmar', () => {
    expect(detectarIntencaoConfirmacao('confirmo')).toBe('confirmar')
  })

  it('"CONFIRMO" (maiúsculo) → confirmar', () => {
    expect(detectarIntencaoConfirmacao('CONFIRMO')).toBe('confirmar')
  })

  it('"sim confirmo obrigado" → confirmar', () => {
    expect(detectarIntencaoConfirmacao('sim confirmo obrigado')).toBe('confirmar')
  })

  it('"✅ Confirmo" (com emoji) → confirmar', () => {
    expect(detectarIntencaoConfirmacao('✅ Confirmo')).toBe('confirmar')
  })

  // ── Ramificação: 'trocar' ───────────────────────────────────────────────────

  it('"Preciso trocar" → trocar', () => {
    expect(detectarIntencaoConfirmacao('Preciso trocar')).toBe('trocar')
  })

  it('"preciso trocar" (minúsculo) → trocar', () => {
    expect(detectarIntencaoConfirmacao('preciso trocar')).toBe('trocar')
  })

  it('"PRECISO TROCAR" (maiúsculo) → trocar', () => {
    expect(detectarIntencaoConfirmacao('PRECISO TROCAR')).toBe('trocar')
  })

  it('"quero trocar" → trocar', () => {
    expect(detectarIntencaoConfirmacao('quero trocar')).toBe('trocar')
  })

  it('"Quero Trocar" (capitalizado) → trocar', () => {
    expect(detectarIntencaoConfirmacao('Quero Trocar')).toBe('trocar')
  })

  it('"nao posso" (sem acento) → trocar', () => {
    expect(detectarIntencaoConfirmacao('nao posso')).toBe('trocar')
  })

  it('"não posso" (com acento) → trocar', () => {
    expect(detectarIntencaoConfirmacao('não posso')).toBe('trocar')
  })

  it('"Não posso ir nesse dia" → trocar', () => {
    expect(detectarIntencaoConfirmacao('Não posso ir nesse dia')).toBe('trocar')
  })

  it('"🔄 Preciso trocar" (com emoji) → trocar', () => {
    expect(detectarIntencaoConfirmacao('🔄 Preciso trocar')).toBe('trocar')
  })

  // ── Ramificação: 'desconhecido' ─────────────────────────────────────────────

  it('"Oi tudo bem?" → desconhecido', () => {
    expect(detectarIntencaoConfirmacao('Oi tudo bem?')).toBe('desconhecido')
  })

  it('"pode ser" → desconhecido', () => {
    expect(detectarIntencaoConfirmacao('pode ser')).toBe('desconhecido')
  })

  it('"não sei" (não é "não posso") → desconhecido', () => {
    expect(detectarIntencaoConfirmacao('não sei')).toBe('desconhecido')
  })

  it('"ok" → desconhecido', () => {
    expect(detectarIntencaoConfirmacao('ok')).toBe('desconhecido')
  })

  it('string vazia → desconhecido', () => {
    expect(detectarIntencaoConfirmacao('')).toBe('desconhecido')
  })

  it('"trocar" sozinho (sem "preciso" ou "quero") → desconhecido', () => {
    // Evita falso positivo em frases como "preciso trocar de roupa"... mas
    // "trocar" sozinho não deve ser reconhecido — requer o contexto completo
    expect(detectarIntencaoConfirmacao('trocar')).toBe('desconhecido')
  })
})

// ── formatarMensagemOrientacao ────────────────────────────────────────────────

describe('formatarMensagemOrientacao', () => {
  it('contém emoji de confirmação ✅', () => {
    expect(formatarMensagemOrientacao()).toContain('✅')
  })

  it('contém emoji de troca 🔄', () => {
    expect(formatarMensagemOrientacao()).toContain('🔄')
  })

  it('contém a palavra "Confirmo"', () => {
    expect(formatarMensagemOrientacao()).toContain('Confirmo')
  })

  it('contém "Preciso trocar"', () => {
    expect(formatarMensagemOrientacao()).toContain('Preciso trocar')
  })

  it('contém "Por favor"', () => {
    expect(formatarMensagemOrientacao()).toContain('Por favor')
  })
})
