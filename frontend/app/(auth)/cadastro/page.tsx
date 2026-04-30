'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useActionState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { cadastrar, type CadastroState } from './actions'

export default function CadastroPage() {
  const router = useRouter()
  const submitted = useRef(false)
  const [state, action, pending] = useActionState<CadastroState, FormData>(cadastrar, null)

  useEffect(() => {
    if (state && 'success' in state && state.success) {
      router.push('/onboarding')
    }
  }, [state, router])

  return (
    <div className="flex min-h-screen">

      {/* Coluna esquerda — apenas desktop */}
      <div className="hidden md:flex md:w-2/5 flex-col items-center justify-start overflow-y-auto pt-8 bg-[#C99563] px-10 text-center">
        <Image src="/logo-vertical.png" alt="Synaxia" width={280} height={310} priority />

        <p className="mt-4 text-xl text-[#81090A] font-medium text-center">
          Servindo juntos, com ordem e comunhão
        </p>
        <div className="w-16 h-0.5 bg-[#81090A]/30 mx-auto mt-3 mb-6" />

        <div className="grid grid-cols-2 gap-3 w-full">
          {[
            { icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2', title: 'Escalas justas', desc: 'Geradas automaticamente com rotatividade' },
            { icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z', title: 'WhatsApp integrado', desc: 'Confirmações e trocas sem sair do app' },
            { icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253', title: 'Leituras automáticas', desc: 'Textos do dia em cada celebração' },
            { icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', title: 'Programação litúrgica', desc: 'Documento mensal gerado em minutos' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="bg-white/25 rounded-xl border border-white/40 p-4 text-left">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth="2">
                <path d={icon}/>
              </svg>
              <p className="text-white font-semibold text-sm mt-2">{title}</p>
              <p className="text-white/70 text-xs mt-1">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-auto pt-6 text-[#81090A]/40 text-xs text-center">
          Synaxia © 2026 · Feito com ✦ para servir melhor
        </div>
      </div>

      {/* Coluna direita */}
      <div className="flex flex-1 flex-col items-center justify-center bg-white px-8 py-12">

        {/* Logo mobile */}
        <div className="flex md:hidden flex-col items-center mb-8">
          <Image src="/logo-vertical.png" alt="Synaxia" width={100} height={110} priority />
        </div>

        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold text-[#81090A] mb-1">Criar conta</h1>
          <p className="text-sm text-[#6B5B55] mb-8">Configure sua paróquia em minutos.</p>

          <form action={(fd) => { submitted.current = true; action(fd) }} className="space-y-4">
            <div>
              <label htmlFor="nome" className="block text-sm font-medium text-[#6B5B55]">
                Nome completo
              </label>
              <input
                id="nome" name="nome" type="text" required autoComplete="name"
                className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2
                           text-sm shadow-sm focus:border-[#81090A] focus:outline-none
                           focus:ring-1 focus:ring-[#81090A]"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#6B5B55]">
                E-mail
              </label>
              <input
                id="email" name="email" type="email" required autoComplete="email"
                className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2
                           text-sm shadow-sm focus:border-[#81090A] focus:outline-none
                           focus:ring-1 focus:ring-[#81090A]"
              />
            </div>

            <div>
              <label htmlFor="senha" className="block text-sm font-medium text-[#6B5B55]">
                Senha
              </label>
              <input
                id="senha" name="senha" type="password" required minLength={8}
                autoComplete="new-password"
                className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2
                           text-sm shadow-sm focus:border-[#81090A] focus:outline-none
                           focus:ring-1 focus:ring-[#81090A]"
              />
            </div>

            <div>
              <label htmlFor="confirma" className="block text-sm font-medium text-[#6B5B55]">
                Confirmar senha
              </label>
              <input
                id="confirma" name="confirma" type="password" required minLength={8}
                autoComplete="new-password"
                className="mt-1 block w-full rounded-md border border-gray-200 px-3 py-2
                           text-sm shadow-sm focus:border-[#81090A] focus:outline-none
                           focus:ring-1 focus:ring-[#81090A]"
              />
            </div>

            {state && 'error' in state && state.error && (
              <p role="alert" className="text-sm text-red-600">{state.error}</p>
            )}

            <button
              type="submit" disabled={pending}
              className="w-full rounded-md bg-[#81090A] px-4 py-3 text-base font-medium
                         text-white shadow-sm hover:bg-[#6B0808] disabled:opacity-50
                         disabled:cursor-not-allowed transition-colors"
            >
              {pending ? 'Criando conta…' : 'Criar conta'}
            </button>

            <p className="text-center text-xs text-[#6B5B55] mt-2">
              Já tem conta?{' '}
              <Link href="/login" className="text-[#81090A] hover:underline">
                Fazer login
              </Link>
            </p>
          </form>
        </div>
      </div>

    </div>
  )
}
