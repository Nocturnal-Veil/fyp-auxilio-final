// path= components/shared/DashboardShell.tsx
"use client"

import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import Sidebar from './Sidebar'
import { createClient } from '@/utils/supabase/client'

interface Props {
  mode: 'user' | 'admin'
  children: React.ReactNode
}

export default function DashboardShell({ mode, children }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  return (
    <div className="flex min-h-screen" style={{ background: '#EFF0F4', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
      <Sidebar
        mode={mode}
        activePath={pathname}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(c => !c)}
        onLogout={handleLogout}
      />
      <main className="flex-1 overflow-auto transition-all duration-300">
        {children}
      </main>
    </div>
  )
}
