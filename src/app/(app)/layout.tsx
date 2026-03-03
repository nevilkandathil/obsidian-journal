import { Sidebar } from '@/components/sidebar'
import { PageTransition } from '@/components/page-transition'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 ml-56 p-6 overflow-auto">
        <PageTransition>{children}</PageTransition>
      </main>
    </div>
  )
}
