import { useLocation, useNavigate, Link } from 'react-router-dom'
import { Menu, LogOut, Store, Search } from 'lucide-react'
import { getAdminBreadcrumbs } from './admin-nav.config'
import { adminDict } from '@/locales/admin'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/Button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

export interface AdminHeaderProps {
  onOpenMobileNav: () => void
}

export function AdminHeader({ onOpenMobileNav }: AdminHeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const clear = useAuthStore((s) => s.clear)

  const breadcrumbs = getAdminBreadcrumbs(location.pathname)

  const handleLogout = () => {
    clear()
    navigate('/login')
  }

  const initial = user?.name?.trim().charAt(0) || adminDict.header.defaultAdminName.charAt(0)

  return (
    <header className="h-16 sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border flex items-center justify-between px-4 md:px-6">
      {/* Left side: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3 overflow-hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenMobileNav}
          aria-label={adminDict.header.openMobileNav}
          className="md:hidden shrink-0"
        >
          <Menu className="w-5 h-5" />
        </Button>

        <Breadcrumb className="hidden sm:flex">
          <BreadcrumbList>
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1
              return (
                <div key={crumb.title} className="flex items-center gap-2">
                  <BreadcrumbItem>
                    {isLast || !crumb.to ? (
                      <BreadcrumbPage>{crumb.title}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <Link to={crumb.to}>{crumb.title}</Link>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                  {!isLast && <BreadcrumbSeparator />}
                </div>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Right side: Search shortcut & User Menu */}
      <div className="flex items-center gap-3">
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-input bg-muted/40 text-muted-foreground text-xs font-medium cursor-pointer hover:bg-muted/70 transition-colors">
          <Search className="w-3.5 h-3.5" />
          <span>{adminDict.header.searchPlaceholder}</span>
          <kbd className="ms-2 px-1.5 py-0.5 text-[10px] font-semibold bg-background border border-border rounded shadow-xs">
            {adminDict.header.searchShortcut}
          </kbd>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={adminDict.header.userMenu}
              className="rounded-full w-9 h-9 border border-border"
            >
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                  {initial}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-semibold truncate leading-none">
                  {user?.name || adminDict.header.defaultAdminName}
                </p>
                <p className="text-xs text-muted-foreground truncate leading-none">
                  {user?.email || 'admin@katteyes.com'}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/" className="flex items-center gap-2 cursor-pointer">
                <Store className="w-4 h-4 text-muted-foreground" />
                <span>{adminDict.header.viewStore}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>{adminDict.header.logout}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
