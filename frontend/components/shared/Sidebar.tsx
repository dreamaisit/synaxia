'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/app/(auth)/login/actions'

const navItems = [
  { href: '/dashboard',                  label: 'Dashboard' },
  { href: '/dashboard/ministerios',      label: 'Ministérios' },
  { href: '/dashboard/membros',          label: 'Membros' },
  { href: '/dashboard/ciclos',           label: 'Ciclos' },
  { href: '/dashboard/escalas',          label: 'Escalas' },
  { href: '/dashboard/substituicoes',    label: 'Substituições' },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex h-full w-64 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex items-center px-6 py-5 border-b border-gray-100">
        <span className="text-lg font-bold tracking-tight text-gray-900">Synaxia</span>
      </div>

      {/* Navegação */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                'flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
              ].join(' ')}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Sair */}
      <div className="px-3 py-4 border-t border-gray-100">
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full items-center rounded-md px-3 py-2 text-sm
                       font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-900
                       transition-colors"
          >
            Sair
          </button>
        </form>
      </div>
    </aside>
  )
}
