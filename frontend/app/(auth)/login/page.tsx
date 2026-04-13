'use client'

import { useActionState } from 'react'
import { signIn, type SignInState } from './actions'

export default function LoginPage() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, null)

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Synaxia</h1>
        <p className="mt-1 text-sm text-gray-500">Gestão de escalas pastorais</p>
      </div>

      <form action={action} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">
            E-mail
          </label>
          <input
            id="email" name="email" type="email"
            required autoComplete="email"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2
                       text-sm shadow-sm focus:border-blue-500 focus:outline-none
                       focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            Senha
          </label>
          <input
            id="password" name="password" type="password"
            required autoComplete="current-password"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2
                       text-sm shadow-sm focus:border-blue-500 focus:outline-none
                       focus:ring-1 focus:ring-blue-500"
          />
        </div>

        {state?.error && (
          <p role="alert" className="text-sm text-red-600">{state.error}</p>
        )}

        <button
          type="submit" disabled={pending}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold
                     text-white shadow-sm hover:bg-blue-500 disabled:opacity-50
                     disabled:cursor-not-allowed"
        >
          {pending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
