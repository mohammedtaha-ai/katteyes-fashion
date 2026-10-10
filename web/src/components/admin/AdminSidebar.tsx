import { NavLink } from 'react-router-dom'
import { Crown, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { adminNavGroups, type AdminNavGroup } from './admin-nav.config'
import { adminDict } from '@/locales/admin'
import { Button } from '@/components/ui/Button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

export interface AdminSidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  className?: string
}

export function AdminSidebar({
  collapsed,
  onToggleCollapse,
  className,
}: AdminSidebarProps) {
  return (
    <aside
      aria-label={`${adminDict.brand.name} ${adminDict.brand.panelSubtitle}`}
      className={cn(
        'hidden md:flex flex-col border-e border-sidebar-border bg-sidebar-background transition-all duration-300 select-none z-20 h-screen sticky top-0',
        collapsed ? 'w-20' : 'w-64',
        className,
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5 text-primary" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-bold text-base tracking-wide text-sidebar-foreground">
                {adminDict.brand.name}
              </span>
              <span className="text-xs text-muted-foreground font-medium">
                {adminDict.brand.panelSubtitle}
              </span>
            </div>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          aria-label={collapsed ? adminDict.header.expandSidebar : adminDict.header.collapseSidebar}
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          {collapsed ? (
            <PanelLeftOpen className="w-5 h-5 rtl:rotate-180" />
          ) : (
            <PanelLeftClose className="w-5 h-5 rtl:rotate-180" />
          )}
        </Button>
      </div>

      {/* Navigation Body */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <AdminSidebarNavContent groups={adminNavGroups} collapsed={collapsed} />
      </div>
    </aside>
  )
}

export interface AdminSidebarNavContentProps {
  groups?: AdminNavGroup[]
  collapsed?: boolean
  onItemClick?: () => void
}

export function AdminSidebarNavContent({
  groups = adminNavGroups,
  collapsed = false,
  onItemClick,
}: AdminSidebarNavContentProps) {
  return (
    <TooltipProvider delayDuration={0}>
      <nav className="space-y-6">
        {groups.map((group, groupIdx) => (
          <div key={group.label} className="space-y-1">
            {!collapsed && (
              <p className="px-3 text-[11px] font-semibold text-muted-foreground tracking-wider uppercase mb-2">
                {group.label}
              </p>
            )}
            {groupIdx > 0 && collapsed && <Separator className="my-2 bg-sidebar-border" />}

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon
                const linkContent = (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/admin'}
                    onClick={onItemClick}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                          : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      )
                    }
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {!collapsed && <span className="truncate">{item.title}</span>}
                  </NavLink>
                )

                if (collapsed) {
                  return (
                    <Tooltip key={item.to}>
                      <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                      <TooltipContent side="left" className="font-medium text-xs">
                        {item.title}
                      </TooltipContent>
                    </Tooltip>
                  )
                }

                return <div key={item.to}>{linkContent}</div>
              })}
            </div>
          </div>
        ))}
      </nav>
    </TooltipProvider>
  )
}
