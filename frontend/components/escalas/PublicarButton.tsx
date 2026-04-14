'use client'

import { useState, useTransition } from 'react'
import { publicarEscala } from '@/app/(dashboard)/dashboard/ciclos/actions'

type Props = { cicloId: string }

export function PublicarButton({ cicloId }: Props) {
  const [confirmando, setConfirmando] = useState(false)
  const [isPending, startTransition]  = useTransition()

  if (isPending) {
    return (
      <button
        disabled
        className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white
                   opacity-60 cursor-not-allowed"
      >
        Publicando…
      </button>
    )
  }

  if (confirmando) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-amber-300 bg-amber-50
                      px-4 py-3">
        <p className="text-sm text-amber-800">
          Esta ação enviará WhatsApp para todos os membros escalados e não pode ser desfeita.
        </p>
        <button
          onClick={() => startTransition(() => publicarEscala(cicloId))}
          className="shrink-0 rounded-md bg-green-600 px-3 py-1.5 text-sm font-semibold
                     text-white hover:bg-green-500"
        >
          Confirmar envio
        </button>
        <button
          onClick={() => setConfirmando(false)}
          className="shrink-0 rounded-md border border-gray-300 px-3 py-1.5 text-sm
                     font-semibold text-gray-700 hover:bg-gray-50"
        >
          Cancelar
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => setConfirmando(true)}
      className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white
                 shadow-sm hover:bg-green-500"
    >
      Publicar escala
    </button>
  )
}
