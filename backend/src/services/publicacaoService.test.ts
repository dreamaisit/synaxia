import { describe, it, expect } from 'vitest'
import {
  formatarMensagemPublicacao,
  type CelebracaoPublicacao,
} from './publicacaoService.js'

// ── Helpers ────────────────────────────────────────────────────────────────────

function cel(overrides: Partial<CelebracaoPublicacao> = {}): CelebracaoPublicacao {
  return {
    data:                '2026-05-04',
    horario:             '10:00',
    tipo_missa:          null,
    leituras_liturgicas: null,
    link_spotify:        null,
    ...overrides,
  }
}

// ── Testes ────────────────────────────────────────────────────────────────────

describe('formatarMensagemPublicacao', () => {
  it('inclui saudação personalizada com nome do membro', () => {
    const msg = formatarMensagemPublicacao('Maria', 'Coral', [cel()])
    expect(msg).toContain('Olá, Maria! 🙏')
  })

  it('inclui nome do ministério', () => {
    const msg = formatarMensagemPublicacao('João', 'Coral SJT', [cel()])
    expect(msg).toContain('Coral SJT')
  })

  it('formata data DD/MM corretamente', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel({ data: '2026-05-04' })])
    expect(msg).toContain('04/05')
  })

  it('formata horário exato (HH:00) sem minutos redundantes', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel({ horario: '10:00' })])
    expect(msg).toContain('10h')
    expect(msg).not.toContain('10h00')
  })

  it('formata horário com minutos quando não é hora exata', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel({ horario: '19:30' })])
    expect(msg).toContain('19h30')
  })

  it('inclui tipo de missa quando fornecido', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel({ tipo_missa: 'Missa das Famílias' })])
    expect(msg).toContain('Missa das Famílias')
  })

  it('mostra "Em breve" quando não há leituras', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel({ leituras_liturgicas: null })])
    expect(msg).toContain('Leituras: Em breve')
  })

  it('mostra leituras quando fornecidas', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [
      cel({ leituras_liturgicas: 'Is 55,10-11; Rm 8,18-23; Mt 13,1-23' }),
    ])
    expect(msg).toContain('Is 55,10-11')
  })

  it('omite linha de Playlist quando link_spotify é null', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel({ link_spotify: null })])
    expect(msg).not.toContain('Playlist')
  })

  it('inclui linha de Playlist quando link_spotify é fornecido', () => {
    const link = 'https://open.spotify.com/playlist/abc123'
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel({ link_spotify: link })])
    expect(msg).toContain(`Playlist: ${link}`)
  })

  it('inclui pedido de confirmação ao final', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [cel()])
    expect(msg).toContain('✅ Confirmo')
    expect(msg).toContain('🔄 Preciso trocar')
  })

  it('lista múltiplas celebrações no mesmo mensagem', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [
      cel({ data: '2026-05-04', horario: '10:00', tipo_missa: 'Missa A' }),
      cel({ data: '2026-05-11', horario: '10:00', tipo_missa: 'Missa B' }),
    ])
    expect(msg).toContain('04/05')
    expect(msg).toContain('11/05')
    expect(msg).toContain('Missa A')
    expect(msg).toContain('Missa B')
  })

  it('celebração com leituras e Spotify: ambos aparecem', () => {
    const link = 'https://open.spotify.com/playlist/xyz'
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [
      cel({
        leituras_liturgicas: 'Gn 1,1-2,2',
        link_spotify:        link,
      }),
    ])
    expect(msg).toContain('Leituras: Gn 1,1-2,2')
    expect(msg).toContain(`Playlist: ${link}`)
  })

  it('múltiplas celebrações: Spotify só aparece onde definido', () => {
    const link = 'https://open.spotify.com/playlist/xyz'
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [
      cel({ data: '2026-05-04', link_spotify: link }),
      cel({ data: '2026-05-11', link_spotify: null }),
    ])
    // Conta ocorrências de "Playlist"
    const ocorrencias = (msg.match(/Playlist/g) ?? []).length
    expect(ocorrencias).toBe(1)
  })

  it('pedido de confirmação aparece uma única vez, ao final', () => {
    const msg = formatarMensagemPublicacao('Ana', 'Coral', [
      cel({ data: '2026-05-04' }),
      cel({ data: '2026-05-11' }),
      cel({ data: '2026-05-18' }),
    ])
    // "Confirmo" deve aparecer exatamente uma vez (no rodapé)
    const ocorrencias = (msg.match(/Confirmo/g) ?? []).length
    expect(ocorrencias).toBe(1)
    // E deve estar depois de todas as celebrações
    const ultimaCel = msg.lastIndexOf('18/05')
    const posConfirmo = msg.indexOf('Confirmo')
    expect(posConfirmo).toBeGreaterThan(ultimaCel)
  })
})
