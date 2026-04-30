'use client'

import { useState } from 'react'
import Image from 'next/image'
import BarraProgresso from '@/components/onboarding/BarraProgresso'
import PassoBemVindo from '@/components/onboarding/PassoBemVindo'
import PassoDadosParoquia from '@/components/onboarding/PassoDadosParoquia'
import PassoHorariosMissa from '@/components/onboarding/PassoHorariosMissa'
import PassoMisterios from '@/components/onboarding/PassoMisterios'
import PassoConviteCoordenadores from '@/components/onboarding/PassoConviteCoordenadores'
import PassoConcluido from '@/components/onboarding/PassoConcluido'
import PassoPrimeiroAcesso from '@/components/onboarding/PassoPrimeiroAcesso'

type Props = {
  tipo: 'paroaco' | 'coordenador'
  nomeUsuario: string
  usernameInicial?: string
}

export default function WizardOrchestrator({ tipo, nomeUsuario, usernameInicial }: Props) {
  const [passo, setPasso]                         = useState(1)
  const [ministeriosAtivos, setMinisteriosAtivos] = useState<string[]>([])
  const [totalConvites, setTotalConvites]         = useState(0)

  const avancar = () => setPasso((p) => p + 1)

  function renderPasso() {
    if (tipo === 'coordenador') {
      switch (passo) {
        case 1: return <PassoBemVindo tipo="coordenador" nomeUsuario={nomeUsuario} onAvancar={avancar} />
        case 2: return <PassoPrimeiroAcesso onAvancar={avancar} usernameInicial={usernameInicial} />
        case 3: return <PassoConcluido tipo="coordenador" totalMisterios={0} totalConvites={0} />
        default: return null
      }
    }

    switch (passo) {
      case 1: return <PassoBemVindo tipo="paroaco" nomeUsuario="Padre" onAvancar={avancar} />
      case 2: return <PassoDadosParoquia onAvancar={avancar} />
      case 3: return <PassoHorariosMissa onAvancar={avancar} />
      case 4: return (
        <PassoMisterios
          onAvancar={(selecionados) => {
            setMinisteriosAtivos(selecionados)
            avancar()
          }}
        />
      )
      case 5: return (
        <PassoConviteCoordenadores
          ministeriosAtivos={ministeriosAtivos}
          onAvancar={(count) => {
            setTotalConvites(count)
            avancar()
          }}
        />
      )
      case 6: return (
        <PassoConcluido
          tipo="paroaco"
          totalMisterios={ministeriosAtivos.length}
          totalConvites={totalConvites}
        />
      )
      default: return null
    }
  }

  return (
    <div className="w-full flex flex-col items-center">
      <Image
        src="/logo_transparente.png"
        alt="Synaxia"
        width={120}
        height={130}
        priority
        className="mb-8"
      />
      <BarraProgresso passoAtual={passo} tipo={tipo} />
      {renderPasso()}
    </div>
  )
}
