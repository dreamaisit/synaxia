'use client'

import { useState, useRef, useEffect } from 'react'

export type Pais = {
  iso: string
  codigo: string
  nome: string
}

export const PAISES: Pais[] = [
  { iso: 'br', codigo: '+55',  nome: 'Brasil' },
  { iso: 'us', codigo: '+1',   nome: 'Estados Unidos' },
  { iso: 'pt', codigo: '+351', nome: 'Portugal' },
  { iso: 'ar', codigo: '+54',  nome: 'Argentina' },
  { iso: 'py', codigo: '+595', nome: 'Paraguai' },
  { iso: 'bo', codigo: '+591', nome: 'Bolívia' },
  { iso: 'uy', codigo: '+598', nome: 'Uruguai' },
]

type Props = {
  value: string
  onChange: (codigo: string) => void
  className?: string
}

export default function SeletorPais({ value, onChange, className }: Props) {
  const [aberto, setAberto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selecionado = PAISES.find((p) => p.codigo === value) ?? PAISES[0]

  useEffect(() => {
    function fecharFora(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setAberto(false)
      }
    }
    document.addEventListener('mousedown', fecharFora)
    return () => document.removeEventListener('mousedown', fecharFora)
  }, [])

  function selecionar(pais: Pais) {
    onChange(pais.codigo)
    setAberto(false)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') setAberto(false)
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setAberto((a) => !a)
    }
  }

  return (
    <div ref={ref} className={`relative ${className ?? ''}`}>
      {/* Botão de disparo */}
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2 py-2
                   bg-white text-sm hover:border-[#81090A] transition-colors
                   focus:border-[#81090A] focus:outline-none focus:ring-1 focus:ring-[#81090A]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://flagcdn.com/24x18/${selecionado.iso}.png`}
          alt={selecionado.nome}
          width={20}
          height={15}
          className="rounded-sm flex-shrink-0"
        />
        <span className="text-gray-700 whitespace-nowrap">{selecionado.codigo}</span>
        <svg
          className={`w-3 h-3 text-gray-400 transition-transform ${aberto ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown */}
      {aberto && (
        <ul
          role="listbox"
          className="absolute z-50 top-full left-0 mt-1 w-52 bg-white border border-gray-200
                     rounded-lg shadow-lg py-1 max-h-60 overflow-y-auto"
        >
          {PAISES.map((pais) => (
            <li
              key={pais.codigo}
              role="option"
              aria-selected={pais.codigo === value}
              tabIndex={0}
              onClick={() => selecionar(pais)}
              onKeyDown={(e) => { if (e.key === 'Enter') selecionar(pais) }}
              className={[
                'flex items-center gap-2.5 px-3 py-2 cursor-pointer text-sm transition-colors',
                pais.codigo === value
                  ? 'bg-[#FAF7F2] text-[#81090A] font-medium'
                  : 'text-gray-700 hover:bg-[#FAF7F2]',
              ].join(' ')}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://flagcdn.com/24x18/${pais.iso}.png`}
                alt={pais.nome}
                width={20}
                height={15}
                className="rounded-sm flex-shrink-0"
              />
              <span>{pais.codigo}</span>
              <span className="text-gray-400 text-xs">{pais.nome}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
