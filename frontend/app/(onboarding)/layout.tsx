export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-start py-10 px-4">
      {children}
    </div>
  )
}
