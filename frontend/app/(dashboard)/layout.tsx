export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 border-r bg-white p-4">
        <p className="font-semibold text-gray-800">Synaxia</p>
        {/* nav será adicionada na próxima sessão */}
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  )
}
