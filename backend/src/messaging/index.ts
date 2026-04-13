export interface MessagingService {
  sendText(whatsapp: string, text: string): Promise<void>
}

export class MockMessagingService implements MessagingService {
  async sendText(whatsapp: string, text: string): Promise<void> {
    console.log(`\n[MOCK WhatsApp → ${whatsapp}]\n${text}\n${'─'.repeat(40)}`)
  }
}

export const messaging: MessagingService = new MockMessagingService()
