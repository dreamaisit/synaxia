import { notFound } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { fecharCiclo, dispararColeta, enviarLembrete, gerarEscala, atualizarLeituras } from '../actions'
import AutoRefresh from '@/components/shared/AutoRefresh'

type EscalaResumo = {
  pediu_troca_contagem: number
  confirmados:          number
  pendentes_contagem:   number
  total_escalados:      number
}

type Celebracao = {
  id: string
  data: string
  horario: string
  tipo_missa: string | null
  leituras_liturgicas: string | null
}

type MembroResposta = {
  id: string
  nome: string
  whatsapp: string
  disponivel_para: number
  total_celebracoes: number
  mensagem_bruta: string | null
}

type MembroPendente = {
  id: string
  nome: string
  whatsapp: string
}

type CicloDetalhe = {
  id: string
  ministerio_id: string
  nome: string
  data_inicio: string
  data_fim: string
  deadline_disponibilidade: string
  status: string
  celebracoes: Celebracao[]
  responderam: MembroResposta[]
  pendentes: MembroPendente[]
}

const STATUS_LABEL: Record<string, string> = {
  rascunho:  'Rascunho',
  coletando: 'Coletando respostas',
  fechado:   'Fechado',
  escalado:  'Escalado',
  publicado: 'Publicado',
}

const STATUS_COLOR: Record<string, string> = {
  rascunho:  'bg-gray-100 text-gray-600',
  coletando: 'bg-yellow-100 text-yellow-800',
  fechado:   'bg-blue-100 text-blue-800',
  escalado:  'bg-purple-100 text-purple-800',
  publicado: 'bg-green-100 text-green-800',
}

function formatarData(data: string) {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function formatarHorario(horario: string) {
  return horario.slice(0, 5)  // HH:MM
}

type Props = { params: Promise<{ id: string }> }

export default async function CicloDetalhePage({ params }: Props) {
  const { id } = await params

  let ciclo: CicloDetalhe

  try {
    ciclo = await apiFetch<CicloDetalhe>(`/api/ciclos/${id}`)
  } catch {
    return notFound()
  }

  // Busca resumo da escala quando já foi gerada (para mostrar contador de pedidos de troca)
  let escalaResumo: EscalaResumo | null = null
  if (ciclo.status === 'escalado' || ciclo.status === 'publicado') {
    escalaResumo = await apiFetch<EscalaResumo>(`/api/ciclos/${id}/escala`).catch(() => null)
  }

  const coletarAction = dispararColeta.bind(null, id)
  const lembreteAction = enviarLembrete.bind(null, id)
  const fecharAction = fecharCiclo.bind(null, id)
  const escalarAction = gerarEscala.bind(null, id)

  const total = ciclo.responderam.length + ciclo.pendentes.length
  const porcentagem = total > 0
    ? Math.round((ciclo.responderam.length / total) * 100)
    : 0

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{ciclo.nome}</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {formatarData(ciclo.data_inicio)} → {formatarData(ciclo.data_fim)}
            {' · '}Deadline: {formatarData(ciclo.deadline_disponibilidade.slice(0, 10))}
          </p>
        </div>
        <span
          className={[
            'shrink-0 inline-flex items-center rounded-full px-3 py-1 text-xs font-medium',
            STATUS_COLOR[ciclo.status] ?? 'bg-gray-100 text-gray-600',
          ].join(' ')}
        >
          {STATUS_LABEL[ciclo.status] ?? ciclo.status}
        </span>
      </div>

      {/* Celebrações */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">
          Celebrações ({ciclo.celebracoes.length})
        </h2>
        <ol className="space-y-3">
          {ciclo.celebracoes.map((cel, i) => {
            const atualizarAction = atualizarLeituras.bind(null, cel.id, id)
            return (
              <li key={cel.id} className="flex items-start gap-3 text-sm text-gray-700">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full
                                 bg-blue-50 text-xs font-semibold text-blue-700 mt-0.5">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span>
                      {formatarData(cel.data)} às {formatarHorario(cel.horario)}
                      {cel.tipo_missa && (
                        <span className="text-gray-500"> — {cel.tipo_missa}</span>
                      )}
                    </span>
                    <form action={atualizarAction}>
                      <button
                        type="submit"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Atualizar leituras
                      </button>
                    </form>
                  </div>
                  {cel.leituras_liturgicas && (
                    <p className="mt-0.5 text-xs text-gray-400">{cel.leituras_liturgicas}</p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Ações */}
      {(ciclo.status === 'rascunho' || ciclo.status === 'coletando' || ciclo.status === 'fechado') && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Ações</h2>
          <div className="flex flex-wrap gap-3">
            {ciclo.status === 'rascunho' && (
              <form action={coletarAction}>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white
                             shadow-sm hover:bg-blue-500"
                >
                  Disparar coleta via WhatsApp
                </button>
              </form>
            )}
            {ciclo.status === 'coletando' && (
              <>
                <form action={lembreteAction}>
                  <button
                    type="submit"
                    className="rounded-md bg-yellow-500 px-4 py-2 text-sm font-semibold text-white
                               shadow-sm hover:bg-yellow-400"
                  >
                    Enviar lembrete aos pendentes ({ciclo.pendentes.length})
                  </button>
                </form>
                <form action={fecharAction}>
                  <button
                    type="submit"
                    className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold
                               text-gray-700 hover:bg-gray-50"
                  >
                    Fechar ciclo
                  </button>
                </form>
              </>
            )}
            {ciclo.status === 'fechado' && (
              <form action={escalarAction}>
                <button
                  type="submit"
                  className="rounded-md bg-purple-600 px-4 py-2 text-sm font-semibold text-white
                             shadow-sm hover:bg-purple-500"
                >
                  Gerar escala
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Progresso de respostas */}
      {total > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">Respostas</h2>
            <span className="text-sm text-gray-500">
              {ciclo.responderam.length}/{total} ({porcentagem}%)
            </span>
          </div>

          {/* Barra de progresso */}
          <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-2 rounded-full bg-green-500 transition-all"
              style={{ width: `${porcentagem}%` }}
            />
          </div>

          {/* Responderam */}
          {ciclo.responderam.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                Responderam
              </p>
              <ul className="divide-y divide-gray-100 rounded-md border border-gray-200">
                {ciclo.responderam.map((m) => (
                  <li key={m.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{m.nome}</p>
                      {m.mensagem_bruta && (
                        <p className="text-xs text-gray-500 mt-0.5 truncate max-w-sm">
                          &ldquo;{m.mensagem_bruta}&rdquo;
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 shrink-0 ml-3">
                      {m.disponivel_para}/{m.total_celebracoes} celebrações
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Pendentes */}
          {ciclo.pendentes.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
                Aguardando resposta
              </p>
              <ul className="divide-y divide-gray-100 rounded-md border border-gray-200">
                {ciclo.pendentes.map((m) => (
                  <li key={m.id} className="flex items-center justify-between px-4 py-3">
                    <p className="text-sm text-gray-700">{m.nome}</p>
                    <span className="text-xs font-mono text-gray-400">{m.whatsapp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Painel de escala — exibido quando escala já foi gerada */}
      {escalaResumo && (
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">Escala</h2>
            <Link
              href={`/dashboard/ciclos/${id}/escala`}
              className="text-sm font-semibold text-purple-700 hover:underline"
            >
              Ver / editar escala →
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center">
              <p className="text-xl font-bold text-green-700">{escalaResumo.confirmados}</p>
              <p className="text-xs font-medium text-green-600 mt-0.5">✅ Confirmados</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-center">
              <p className="text-xl font-bold text-gray-600">{escalaResumo.pendentes_contagem}</p>
              <p className="text-xs font-medium text-gray-500 mt-0.5">⏳ Pendentes</p>
            </div>
            <div className={[
              'rounded-lg border p-3 text-center',
              escalaResumo.pediu_troca_contagem > 0
                ? 'border-amber-300 bg-amber-50'
                : 'border-gray-200 bg-gray-50',
            ].join(' ')}>
              <p className={`text-xl font-bold ${escalaResumo.pediu_troca_contagem > 0 ? 'text-amber-700' : 'text-gray-400'}`}>
                {escalaResumo.pediu_troca_contagem}
              </p>
              <p className={`text-xs font-medium mt-0.5 ${escalaResumo.pediu_troca_contagem > 0 ? 'text-amber-600' : 'text-gray-400'}`}>
                🔄 Pediu troca
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-4">
        <Link href="/dashboard/ciclos" className="text-sm text-blue-600 hover:underline">
          ← Voltar para ciclos
        </Link>
      </div>

      {ciclo.status === 'coletando' && <AutoRefresh />}
    </div>
  )
}
