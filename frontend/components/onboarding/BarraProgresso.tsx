type Props = {
  passoAtual: number
  tipo: 'paroaco' | 'coordenador'
}

const ROTULOS_PAROACO = [
  'Boas-vindas',
  'Paróquia',
  'Missas',
  'Ministérios',
  'Coordenadores',
  'Concluído',
]

const ROTULOS_COORDENADOR = [
  'Boas-vindas',
  'Sua senha',
  'Concluído',
]

export default function BarraProgresso({ passoAtual, tipo }: Props) {
  const rotulos = tipo === 'paroaco' ? ROTULOS_PAROACO : ROTULOS_COORDENADOR
  const total   = rotulos.length

  return (
    <div className="w-full max-w-2xl mb-8">
      <div className="flex items-start justify-between">
        {rotulos.map((rotulo, i) => {
          const num       = i + 1
          const concluido = num < passoAtual
          const ativo     = num === passoAtual

          return (
            <div key={num} className="flex flex-col items-center flex-1">
              {/* Linha conectora + bolinha */}
              <div className="flex items-center w-full">
                {/* Linha esquerda */}
                {i > 0 && (
                  <div className={[
                    'flex-1 h-0.5',
                    concluido || ativo ? 'bg-[#81090A]' : 'bg-gray-200',
                  ].join(' ')} />
                )}

                {/* Bolinha */}
                <div className={[
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0',
                  concluido
                    ? 'bg-[#81090A] text-white'
                    : ativo
                      ? 'bg-[#81090A] text-white ring-4 ring-[#81090A]/20'
                      : 'bg-white border-2 border-gray-200 text-gray-400',
                ].join(' ')}>
                  {concluido ? '✓' : num}
                </div>

                {/* Linha direita */}
                {i < total - 1 && (
                  <div className={[
                    'flex-1 h-0.5',
                    concluido ? 'bg-[#81090A]' : 'bg-gray-200',
                  ].join(' ')} />
                )}
              </div>

              {/* Rótulo */}
              <span className={[
                'mt-1.5 text-xs text-center leading-tight',
                ativo ? 'text-[#81090A] font-semibold' : 'text-gray-400',
              ].join(' ')}>
                {rotulo}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
