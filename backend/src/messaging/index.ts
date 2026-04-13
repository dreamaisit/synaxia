export interface MessagingService {
  sendText(whatsapp: string, text: string): Promise<void>
}

export class MockMessagingService implements MessagingService {
  async sendText(whatsapp: string, text: string): Promise<void> {
    console.log(`\n[MOCK WhatsApp → ${whatsapp}]\n${text}\n${'─'.repeat(40)}`)
  }
}

// ── Proxy ─────────────────────────────────────────────────────────────────────
// Permite trocar a implementação em runtime (Mock → Baileys) sem alterar a API
// usada pelas rotas. Começa com Mock; server.ts injeta Baileys quando habilitado.

class MessagingProxy implements MessagingService {
  private _impl: MessagingService = new MockMessagingService()

  setImpl(impl: MessagingService): void {
    this._impl = impl
  }

  async sendText(whatsapp: string, text: string): Promise<void> {
    return this._impl.sendText(whatsapp, text)
  }
}

export const messaging = new MessagingProxy()

/** Troca a implementação ativa. Chamado por server.ts quando WHATSAPP_ENABLED=true. */
export function setMessagingImpl(impl: MessagingService): void {
  messaging.setImpl(impl)
}
