'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Calendar, BarChart3, Upload } from 'lucide-react'

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/statistics', label: 'Statistics', icon: BarChart3 },
  { href: '/import', label: 'Import CSV', icon: Upload },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed left-0 top-0 h-full w-56 flex flex-col border-r border-white/10 bg-white/[0.02] backdrop-blur-md z-50">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-white/10">
        <h1 className="text-lg font-semibold tracking-tight text-foreground">
          Obsidian<span className="text-[#00C896]">.</span>
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">Options Journal</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-[#00C896]/10 text-[#00C896]'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
