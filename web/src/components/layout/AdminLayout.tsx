import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AdminSidebar, AdminSidebarNavContent } from '@/components/admin/AdminSidebar'
import { AdminHeader } from '@/components/admin/AdminHeader'
import { adminNavGroups } from '@/components/admin/admin-nav.config'
import { adminDict } from '@/locales/admin'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Crown } from 'lucide-react'

const SIDEBAR_COLLAPSED_KEY = 'katteyes_admin_sidebar_collapsed'

export function AdminLayout() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
    } catch {
      return false
    }
  })

  const [mobileOpen, setMobileOpen] = useState(false)

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  // Close mobile drawer on route navigation
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  return (
    <div dir="rtl" className="min-h-screen bg-muted/20 flex text-foreground">
      {/* Desktop Persistent Sidebar */}
      <AdminSidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
      />

      {/* Mobile Off-Canvas Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="right" className="w-72 p-0 flex flex-col bg-sidebar-background border-sidebar-border">
          <div className="h-16 flex items-center gap-3 px-4 border-b border-sidebar-border">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Crown className="w-5 h-5 text-primary" />
            </div>
            <div>
              <SheetTitle className="font-bold text-base text-sidebar-foreground">
                {adminDict.brand.name}
              </SheetTitle>
              <p className="text-xs text-muted-foreground font-medium">
                {adminDict.brand.panelSubtitle}
              </p>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <AdminSidebarNavContent
              groups={adminNavGroups}
              collapsed={false}
              onItemClick={() => setMobileOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader onOpenMobileNav={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden">
          <div className="max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
