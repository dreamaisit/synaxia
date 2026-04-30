import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  type WASocket,
} from '@whiskeysockets/baileys'

// Remove sufixos de JID do WhatsApp, retornando apenas dígitos
function extrairNumero(jid: string): string {
  return jid.replace(/@s\.whatsapp\.net|@lid|@g\.us/g, '')
}
import { Boom } from '@hapi/boom'
import qrcode from 'qrcode-terminal'
import type { MessagingService } from './index.js'
import { processarMensagemInbound } from '../services/disponibilidadeService.js'

export class BaileysMessagingService implements MessagingService {
  private socket: WASocket | null = null
  private sessionDir: string = './sessions/baileys'

  async initialize(sessionDir: string): Promise<void> {
    this.sessionDir = sessionDir
    await this._connect()
  }

  private async _connect(): Promise<void> {
    const { state, saveCreds } = await useMultiFileAuthState(this.sessionDir)
    const { version } = await fetchLatestBaileysVersion()

    const sock = makeWASocket({
      version,
      auth: state,
      // Aumenta o tempo de espera do handshake para 60s.
      // O padrão de 20s pode expirar antes do usuário escanear o QR.
      connectTimeoutMs: 60_000,
      // Desabilita logs verbosos do Baileys no console
      logger: {
        level: 'silent',
        trace: () => {},
        debug: () => {},
        info:  () => {},
        warn:  (obj: unknown, msg: string) => console.warn('[Baileys]', msg, obj),
        error: (obj: unknown, msg: string) => console.error('[Baileys]', msg, obj),
        fatal: (obj: unknown, msg: string) => console.error('[Baileys FATAL]', msg, obj),
        child: () => ({ level: 'silent', trace: () => {}, debug: () => {}, info: () => {}, warn: () => {}, error: () => {}, fatal: () => {}, child: () => ({} as any) }),
      } as any,
    })

    // Persiste credenciais quando atualizadas
    sock.ev.on('creds.update', saveCreds)

    // Gerencia estado da conexão
    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update

      if (qr) {
        qrcode.generate(qr, { small: true })
        console.log(`[Baileys] Novo QR gerado às ${new Date().toLocaleTimeString()}`)
        console.log('[Baileys] Escaneie o QR Code acima com o WhatsApp da paróquia.')
      }

      if (connection === 'open') {
        console.log('[Baileys] ✓ WhatsApp conectado com sucesso.')
        this.socket = sock
      }

      if (connection === 'close') {
        const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut

        console.log(`[Baileys] Conexão encerrada (código ${statusCode}). Reconectando: ${shouldReconnect}`)
        this.socket = null

        if (shouldReconnect) {
          // Aguarda 3s antes de reconectar para não sobrecarregar
          setTimeout(() => this._connect().catch(console.error), 3000)
        } else {
          console.warn('[Baileys] Sessão encerrada (logout). Delete a pasta de sessão e reinicie para parear novamente.')
        }
      }
    })

    // ── Mensagens inbound ─────────────────────────────────────────────────────
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      console.log('[Baileys] messages.upsert recebido:', JSON.stringify({ type, count: messages.length }))

      // Ignora histórico de mensagens — só processa novas
      if (type !== 'notify') return

      const paroquiaId = process.env.PARISH_ID
      if (!paroquiaId) {
        console.warn('[Baileys] PARISH_ID não configurado — mensagens inbound ignoradas.')
        return
      }

      for (const msg of messages) {
        console.log('[Baileys] msg:', {
          from: msg.key.remoteJid,
          fromMe: msg.key.fromMe,
          type,
          text: msg.message?.conversation,
        })
        console.log('[Baileys] msg completo:', JSON.stringify(msg.key, null, 2))

        // Ignora mensagens enviadas pelo próprio bot
        if (msg.key.fromMe) continue

        const key = msg.key as typeof msg.key & { addressingMode?: string; remoteJidAlt?: string }
        const jid = (key.addressingMode === 'lid' && key.remoteJidAlt)
          ? key.remoteJidAlt
          : (msg.key.remoteJid ?? '')

        // Ignora grupos (JIDs de grupo terminam em @g.us)
        if (jid.endsWith('@g.us')) continue

        const whatsapp = extrairNumero(jid)
        const conteudo =
          msg.message?.conversation ??
          msg.message?.extendedTextMessage?.text ??
          null

        if (!conteudo) continue

        console.log(`[Baileys] ← Mensagem de ${whatsapp}: "${conteudo}"`)

        processarMensagemInbound(whatsapp, conteudo, paroquiaId).catch((err) =>
          console.error('[Baileys] Erro ao processar mensagem inbound:', err),
        )
      }
    })
  }

  async sendText(whatsapp: string, text: string): Promise<void> {
    if (!this.socket) {
      console.warn(`[Baileys] Socket não pronto — mensagem para ${whatsapp} descartada.`)
      return
    }

    const jid = `${whatsapp}@s.whatsapp.net`
    await this.socket.sendMessage(jid, { text })
  }
}
