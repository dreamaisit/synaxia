type Props = {
  tipo: 'paroaco' | 'coordenador'
  nomeUsuario: string
  onAvancar: () => void
}

export default function PassoBemVindo({ tipo, nomeUsuario, onAvancar }: Props) {
  const isPadreco = tipo === 'paroaco'

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-lg text-center">
      <div className="text-5xl mb-4">{isPadreco ? '⛪' : '🙏'}</div>

      <h1 className="text-2xl font-semibold text-[#81090A] mb-2">
        Bem-vindo, {nomeUsuario}!
      </h1>

      {isPadreco ? (
        <>
          <p className="text-[#6B5B55] text-sm mb-6">
            Vamos configurar sua paróquia em poucos minutos.
            Você definirá os horários de missas, os ministérios ativos
            e convidará seus coordenadores.
          </p>
          <ul className="text-left space-y-2 mb-8 text-sm text-[#6B5B55]">
            {[
              'Dados da paróquia',
              'Horários de missas regulares',
              'Ministérios pastorais ativos',
              'Convite para coordenadores',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="text-[#C99563]">✦</span>
                {item}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-[#6B5B55] text-sm mb-8">
          Você foi convidado para coordenar um ministério no Synaxia.
          Antes de começar, defina sua senha de acesso.
        </p>
      )}

      <button
        onClick={onAvancar}
        className="w-full rounded-lg bg-[#81090A] px-6 py-3 text-base
                   font-medium text-white hover:bg-[#6B0808] transition-colors"
      >
        Começar
      </button>
    </div>
  )
}
