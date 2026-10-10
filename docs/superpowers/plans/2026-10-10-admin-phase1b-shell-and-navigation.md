# Katteyes Admin Phase 1B — Admin Shell & Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the Katteyes Admin layout into a luxury, responsive, enterprise-grade Admin Shell (`AdminSidebar`, `AdminHeader`, and refactored `AdminLayout`) powered by Phase 1A design tokens and primitives, supporting collapsible sidebar with `localStorage` persistence, off-canvas mobile drawer, dynamic Arabic breadcrumbs, user profile dropdown, and a verified source contract.

**Architecture:** Build modular components in `web/src/components/admin/` (`AdminSidebar.tsx`, `AdminHeader.tsx`) and wire them into `web/src/components/layout/AdminLayout.tsx`. Consume Phase 1A atomic primitives (`Sheet`, `DropdownMenu`, `Breadcrumb`, `Avatar`, `Button`, `Tooltip`, `Separator`). Persist sidebar collapse state under `'katteyes_admin_sidebar_collapsed'`. Ensure 100% RTL support using CSS logical properties. Maintain a verified source contract under `docs/contracts/web/components/layout/AdminLayout.contract.yaml`.

**Tech Stack:** React 19, TypeScript, React Router v7, Lucide React, Zustand (`useAuthStore`), Tailwind CSS, Radix UI Primitives, Vitest, Docker.

**Spec Reference:** `docs/superpowers/specs/2026-09-22-admin-redesign-phase1-design.md` §3 (Phase 1B).

## Global Constraints
- **ALL tooling inside Docker:** Use `docker compose exec -T web npm test -- ... --run` for tests, `docker compose exec -T web npm run lint` for linter, and `docker compose exec -T web npm run build` for production builds. Never run npm on the Windows host directly.
- **Semantic Tokens Exclusively:** Use semantic variables from Phase 1A (`bg-sidebar-background`, `text-sidebar-foreground`, `bg-sidebar-primary`, `border-sidebar-border`, `bg-background`, `border-border`, etc.). Zero hardcoded palette names (`amber-600`, `zinc-900`).
- **Icon Directionality:** Directional icons (`ChevronRight`, `ChevronLeft`, `PanelLeft`, `PanelRight`) mirror in RTL. Content icons (`LayoutDashboard`, `Package`, `FolderTree`, `ShoppingCart`, `Users`, `Settings`, `Search`, `LogOut`, `Menu`, `X`) NEVER rotate.
- **RTL & Logical Properties:** Use CSS logical properties (`ps-*`, `pe-*`, `start-*`, `end-*`, `ms-*`, `me-*`) for padding, margin, and absolute positioning.
- **Zero Hardcoded UI Strings (i18n-Ready Dictionary):** 100% of user-facing labels, group titles, button text, aria-labels, placeholders, and breadcrumbs MUST be defined in dedicated dictionary files under `web/src/locales/ar/admin.ts`. Components must NEVER hardcode Arabic strings directly in JSX. Adding a new language later (e.g., `web/src/locales/en/admin.ts`) will require zero component refactoring.
- **Non-Regression:** Zero page diffs on existing page contents (`git diff --name-only 4044ae6fc3a36c2a8a42f1f596a4084ca6f0d862..HEAD -- web/src/pages`).
- **Strict Naming Conventions:**
  - React components: `PascalCase` (e.g., `AdminSidebar.tsx`, `AdminHeader.tsx`, `AdminLayout.tsx`).
  - Config, helpers, utilities: `kebab-case` (e.g., `admin-nav.config.ts`).
  - Translation dictionaries: `web/src/locales/<lang>/admin.ts` exporting `<scope><Lang>` and re-exported via `web/src/locales/<scope>.ts`.
  - UI primitives: adhere to established repo conventions (`breadcrumb.tsx`, `sheet.tsx`, `dialog.tsx`), with canonical `Button.tsx` (uppercase) retained for zero-breakage backward compatibility.
- **Source Contract Enforcement:** Every stateful or boundary component carries a living contract validated by `source-contracts.test.ts`.

---

### Task 1: Admin UI Localization Dictionary & Navigation Data Structure

**Files:**
- Create: `web/src/locales/ar/admin.ts`
- Create: `web/src/locales/admin.ts`
- Create: `web/src/components/admin/admin-nav.config.ts`
- Test: `web/src/__tests__/components/admin/admin-nav.test.ts`

**Interfaces:**
- Consumes: `lucide-react` icons
- Produces:
  - `adminDict`: Structured typed dictionary of all admin UI strings (brand, nav groups, nav items, header, breadcrumbs).
  - `AdminDictionary`: TypeScript interface matching dictionary shape for multi-language support.
  - `AdminNavItem`: `{ title: string, to: string, icon: LucideIcon, badge?: string }`
  - `AdminNavGroup`: `{ label: string, items: AdminNavItem[] }`
  - `adminNavGroups`: Hierarchical array of navigation items sourcing labels from `adminDict`.
  - `getAdminBreadcrumbs(pathname: string)`: Helper returning `{ title: string, to?: string }[]` for the current admin path.

- [ ] **Step 0: Pre-flight Verification of Phase 1A Primitives & Baseline**

Run in Docker:
```bash
docker compose exec -T web ls src/components/ui/Button.tsx src/components/ui/sheet.tsx src/components/ui/dropdown-menu.tsx src/components/ui/breadcrumb.tsx src/components/ui/avatar.tsx src/components/ui/tooltip.tsx src/components/ui/separator.tsx
git diff --name-only 4044ae6fc3a36c2a8a42f1f596a4084ca6f0d862..HEAD -- web/src/pages
```
Expected: All primitives exist and git diff is completely empty (zero changes on existing pages).

- [ ] **Step 1: Write test for dictionary, navigation config, and breadcrumb helper**

```typescript
// web/src/__tests__/components/admin/admin-nav.test.ts
import { describe, it, expect } from 'vitest'
import { adminDict } from '@/locales/admin'
import { adminNavGroups, getAdminBreadcrumbs } from '@/components/admin/admin-nav.config'

describe('Admin Navigation Config & Localization Dictionary', () => {
  it('contains structured localization dictionary without missing keys', () => {
    expect(adminDict.brand.name).toBe('Katteyes')
    expect(adminDict.brand.panelSubtitle).toBe('لوحة الإدارة')
    expect(adminDict.navGroups.overview).toBe('نظرة عامة')
    expect(adminDict.navGroups.commerce).toBe('التجارة والكتالوج')
    expect(adminDict.navGroups.management).toBe('الإدارة')
    expect(adminDict.navItems.products).toBe('المنتجات')
  })

  it('contains structured navigation groups that source labels from dictionary', () => {
    expect(adminNavGroups.length).toBeGreaterThanOrEqual(3)
    const labels = adminNavGroups.map((g) => g.label)
    expect(labels).toContain(adminDict.navGroups.overview)
    expect(labels).toContain(adminDict.navGroups.commerce)
    expect(labels).toContain(adminDict.navGroups.management)
  })

  it('resolves correct breadcrumbs for root /admin', () => {
    const crumbs = getAdminBreadcrumbs('/admin')
    expect(crumbs).toEqual([
      { title: adminDict.breadcrumbs.admin, to: '/admin' },
    ])
  })

  it('resolves correct breadcrumbs for nested routes /admin/products', () => {
    const crumbs = getAdminBreadcrumbs('/admin/products')
    expect(crumbs).toEqual([
      { title: adminDict.breadcrumbs.admin, to: '/admin' },
      { title: adminDict.breadcrumbs.products, to: '/admin/products' },
    ])
  })

  it('resolves correct breadcrumbs for sub-routes /admin/products/new', () => {
    const crumbs = getAdminBreadcrumbs('/admin/products/new')
    expect(crumbs).toEqual([
      { title: adminDict.breadcrumbs.admin, to: '/admin' },
      { title: adminDict.breadcrumbs.products, to: '/admin/products' },
      { title: adminDict.breadcrumbs.new },
    ])
  })
})
```

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/admin-nav.test.ts --run`
Expected: FAIL (modules not found)

- [ ] **Step 3: Implement `web/src/locales/ar/admin.ts` and `web/src/locales/admin.ts`**

```typescript
// web/src/locales/ar/admin.ts
export const adminAr = {
  brand: {
    name: 'Katteyes',
    panelSubtitle: 'لوحة الإدارة',
  },
  navGroups: {
    overview: 'نظرة عامة',
    commerce: 'التجارة والكتالوج',
    management: 'الإدارة',
  },
  navItems: {
    dashboard: 'لوحة التحكم',
    products: 'المنتجات',
    categories: 'الأقسام',
    orders: 'الطلبات',
    users: 'المستخدمون',
    settings: 'الإعدادات',
  },
  header: {
    searchPlaceholder: 'بحث سريع...',
    searchShortcut: '⌘K',
    openMobileNav: 'فتح قائمة الجوال',
    collapseSidebar: 'طي القائمة الجانبية',
    expandSidebar: 'توسيع القائمة الجانبية',
    userMenu: 'قائمة المستخدم',
    viewStore: 'عرض المتجر',
    logout: 'تسجيل الخروج',
    defaultAdminName: 'المدير',
  },
  breadcrumbs: {
    admin: 'لوحة التحكم',
    products: 'المنتجات',
    new: 'إضافة منتج',
    categories: 'الأقسام',
    orders: 'الطلبات',
    users: 'المستخدمون',
    settings: 'الإعدادات',
  },
} as const

export type AdminDictionary = typeof adminAr
```

```typescript
// web/src/locales/admin.ts
import { adminAr, type AdminDictionary } from './ar/admin'

// Current active locale is Arabic. Adding English later simply imports adminEn here.
export const adminDict: AdminDictionary = adminAr
export type { AdminDictionary }
```

- [ ] **Step 4: Implement `web/src/components/admin/admin-nav.config.ts` consuming `adminDict`**

```typescript
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Users,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import { adminDict } from '@/locales/admin'

export interface AdminNavItem {
  title: string
  to: string
  icon: LucideIcon
  badge?: string
}

export interface AdminNavGroup {
  label: string
  items: AdminNavItem[]
}

export const adminNavGroups: AdminNavGroup[] = [
  {
    label: adminDict.navGroups.overview,
    items: [
      { title: adminDict.navItems.dashboard, to: '/admin', icon: LayoutDashboard },
    ],
  },
  {
    label: adminDict.navGroups.commerce,
    items: [
      { title: adminDict.navItems.products, to: '/admin/products', icon: Package },
      { title: adminDict.navItems.categories, to: '/admin/categories', icon: FolderTree },
      { title: adminDict.navItems.orders, to: '/admin/orders', icon: ShoppingCart },
    ],
  },
  {
    label: adminDict.navGroups.management,
    items: [
      { title: adminDict.navItems.users, to: '/admin/users', icon: Users },
      { title: adminDict.navItems.settings, to: '/admin/settings', icon: Settings },
    ],
  },
]

export interface BreadcrumbItemData {
  title: string
  to?: string
}

export function getAdminBreadcrumbs(pathname: string): BreadcrumbItemData[] {
  const segments = pathname.split('/').filter(Boolean)
  if (segments.length === 0 || segments[0] !== 'admin') {
    return [{ title: adminDict.breadcrumbs.admin, to: '/admin' }]
  }

  const breadcrumbs: BreadcrumbItemData[] = [{ title: adminDict.breadcrumbs.admin, to: '/admin' }]

  if (segments.length === 1) {
    return breadcrumbs
  }

  let currentPath = '/admin'
  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i]
    currentPath += `/${seg}`
    const isLast = i === segments.length - 1
    const title = (adminDict.breadcrumbs as Record<string, string>)[seg] || seg

    breadcrumbs.push({
      title,
      to: isLast ? undefined : currentPath,
    })
  }

  return breadcrumbs
}
```

- [ ] **Step 5: Run test in Docker to confirm it passes**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/admin-nav.test.ts --run`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add web/src/locales/ar/admin.ts web/src/locales/admin.ts web/src/components/admin/admin-nav.config.ts web/src/__tests__/components/admin/admin-nav.test.ts
git commit -m "feat(admin): add i18n dictionary architecture and admin navigation config"
```

---

### Task 2: Admin Sidebar Component (`AdminSidebar.tsx`)

**Files:**
- Create: `web/src/components/admin/AdminSidebar.tsx`
- Test: `web/src/__tests__/components/admin/AdminSidebar.test.tsx`

**Interfaces:**
- Consumes: `adminNavGroups` from `./admin-nav.config`, `adminDict` from `@/locales/admin`, `@/components/ui/Button`, `@/components/ui/tooltip`, `@/components/ui/separator`
- Produces: `<AdminSidebar collapsed={collapsed} onToggleCollapse={onToggle} />` and `<AdminSidebarNavContent />` (reusable inside mobile Sheet).

- [ ] **Step 1: Write test for AdminSidebar**

```typescript
// web/src/__tests__/components/admin/AdminSidebar.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { adminDict } from '@/locales/admin'

describe('AdminSidebar', () => {
  it('renders brand identity and navigation links in expanded state sourced from dictionary', () => {
    render(
      <MemoryRouter initialEntries={['/admin/products']}>
        <AdminSidebar collapsed={false} onToggleCollapse={() => {}} />
      </MemoryRouter>
    )

    expect(screen.getByText(adminDict.brand.name)).toBeInTheDocument()
    expect(screen.getByText(adminDict.brand.panelSubtitle)).toBeInTheDocument()
    expect(screen.getByText(adminDict.navItems.products)).toBeInTheDocument()
    expect(screen.getByText(adminDict.navItems.categories)).toBeInTheDocument()
    expect(screen.getByText(adminDict.navItems.orders)).toBeInTheDocument()
  })

  it('renders collapsed state with icon buttons and tooltips', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminSidebar collapsed={true} onToggleCollapse={() => {}} />
      </MemoryRouter>
    )

    // In collapsed mode, textual titles are hidden from sidebar body
    expect(screen.queryByText(adminDict.navGroups.commerce)).not.toBeInTheDocument()
    // Brand mark is still rendered with accessible label
    expect(screen.getByLabelText(`${adminDict.brand.name} ${adminDict.brand.panelSubtitle}`)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/AdminSidebar.test.tsx --run`
Expected: FAIL

- [ ] **Step 3: Implement `web/src/components/admin/AdminSidebar.tsx` consuming `adminDict`**

```tsx
// web/src/components/admin/AdminSidebar.tsx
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

interface AdminSidebarProps {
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

interface AdminSidebarNavContentProps {
  groups: AdminNavGroup[]
  collapsed?: boolean
  onItemClick?: () => void
}

export function AdminSidebarNavContent({
  groups,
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
```

- [ ] **Step 4: Run test in Docker to confirm it passes**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/AdminSidebar.test.tsx --run`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add web/src/components/admin/AdminSidebar.tsx web/src/__tests__/components/admin/AdminSidebar.test.tsx
git commit -m "feat(admin): implement collapsible AdminSidebar with tooltip and dictionary support"
```

---

### Task 3: Admin Header Component (`AdminHeader.tsx`)

**Files:**
- Create: `web/src/components/admin/AdminHeader.tsx`
- Test: `web/src/__tests__/components/admin/AdminHeader.test.tsx`

**Interfaces:**
- Consumes:
  - `getAdminBreadcrumbs` from `./admin-nav.config`
  - `adminDict` from `@/locales/admin`
  - `useAuthStore` from `@/stores/auth-store`
  - Phase 1A primitives: `Breadcrumb`, `DropdownMenu`, `Avatar`, `Button`, `Sheet`
- Produces: `<AdminHeader onOpenMobileNav={onOpenMobile} />`

- [ ] **Step 1: Write test for AdminHeader**

```typescript
// web/src/__tests__/components/admin/AdminHeader.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AdminHeader } from '@/components/admin/AdminHeader'
import { useAuthStore } from '@/stores/auth-store'
import { adminDict } from '@/locales/admin'

describe('AdminHeader', () => {
  beforeEach(() => {
    useAuthStore.setState({
      token: 'admin-token',
      user: { id: 1, name: 'سارة الإدارية', email: 'admin@katteyes.com', role: 'admin' },
    })
  })

  it('renders dynamic breadcrumbs and user avatar with initials', () => {
    render(
      <MemoryRouter initialEntries={['/admin/products']}>
        <AdminHeader onOpenMobileNav={() => {}} />
      </MemoryRouter>
    )

    expect(screen.getByText(adminDict.breadcrumbs.products)).toBeInTheDocument()
    expect(screen.getByText('س')).toBeInTheDocument() // Initial of سارة
  })

  it('triggers onOpenMobileNav when hamburger menu button is clicked', async () => {
    const user = userEvent.setup()
    const onOpenMobile = vi.fn()

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminHeader onOpenMobileNav={onOpenMobile} />
      </MemoryRouter>
    )

    const menuBtn = screen.getByLabelText(adminDict.header.openMobileNav)
    await user.click(menuBtn)
    expect(onOpenMobile).toHaveBeenCalledTimes(1)
  })

  it('opens user dropdown menu with logout option from dictionary', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminHeader onOpenMobileNav={() => {}} />
      </MemoryRouter>
    )

    const avatarBtn = screen.getByLabelText(adminDict.header.userMenu)
    await user.click(avatarBtn)

    expect(screen.getByText('سارة الإدارية')).toBeInTheDocument()
    expect(screen.getByText('admin@katteyes.com')).toBeInTheDocument()
    expect(screen.getByText(adminDict.header.logout)).toBeInTheDocument()
    expect(screen.getByText(adminDict.header.viewStore)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/AdminHeader.test.tsx --run`
Expected: FAIL

- [ ] **Step 3: Implement `web/src/components/admin/AdminHeader.tsx` consuming `adminDict`**

```tsx
// web/src/components/admin/AdminHeader.tsx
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

interface AdminHeaderProps {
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

  const initial = user?.name ? user.name.trim().charAt(0) : 'م'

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
```

- [ ] **Step 4: Run test in Docker to confirm it passes**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/AdminHeader.test.tsx --run`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add web/src/components/admin/AdminHeader.tsx web/src/__tests__/components/admin/AdminHeader.test.tsx
git commit -m "feat(admin): implement AdminHeader with dynamic breadcrumbs, search, and user menu"
```

---

### Task 4: Unified Admin Layout Refactoring (`AdminLayout.tsx`)

**Files:**
- Modify: `web/src/components/layout/AdminLayout.tsx`
- Test: `web/src/__tests__/components/layout/AdminLayout.test.tsx`
- Create: `docs/contracts/web/components/layout/AdminLayout.contract.yaml`

**Interfaces:**
- Consumes:
  - `AdminSidebar` and `AdminSidebarNavContent` from `@/components/admin/AdminSidebar`
  - `AdminHeader` from `@/components/admin/AdminHeader`
  - `adminDict` from `@/locales/admin`
  - `Sheet`, `SheetContent`, `SheetTitle` from `@/components/ui/sheet`
- Produces: Refactored `<AdminLayout />` coordinating desktop collapsible sidebar, mobile sheet drawer, and main content `<Outlet />`.

- [ ] **Step 1: Write integration test for AdminLayout**

```typescript
// web/src/__tests__/components/layout/AdminLayout.test.tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { useAuthStore } from '@/stores/auth-store'
import { adminDict } from '@/locales/admin'

describe('AdminLayout', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState({
      token: 'admin-token',
      user: { id: 1, name: 'أحمد الإداري', email: 'ahmed@katteyes.com', role: 'admin' },
    })
  })

  it('renders sidebar, header, and nested route outlet', () => {
    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin/orders" element={<div>قائمة الطلبات هنا</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    expect(screen.getByText('قائمة الطلبات هنا')).toBeInTheDocument()
    expect(screen.getByText(adminDict.brand.name)).toBeInTheDocument()
    expect(screen.getByText('أ')).toBeInTheDocument()
  })

  it('renders root shell with dir="rtl" attribute', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<div>الرئيسية</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    const rootDiv = container.querySelector('[dir="rtl"]')
    expect(rootDiv).toBeInTheDocument()
  })

  it('persists sidebar collapse state in localStorage on toggle', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<div>الرئيسية</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    )

    const toggleBtn = screen.getByLabelText(adminDict.header.collapseSidebar)
    await user.click(toggleBtn)

    expect(localStorage.getItem('katteyes_admin_sidebar_collapsed')).toBe('true')
  })
})
```

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/components/layout/AdminLayout.test.tsx --run`
Expected: FAIL

- [ ] **Step 3: Refactor `web/src/components/layout/AdminLayout.tsx` consuming `adminDict`**

```tsx
// web/src/components/layout/AdminLayout.tsx
import { useState, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { AdminSidebar, AdminSidebarNavContent } from '@/components/admin/AdminSidebar'
import { AdminHeader } from '@/components/admin/AdminHeader'
import { adminNavGroups } from '@/components/admin/admin-nav.config'
import { adminDict } from '@/locales/admin'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Crown } from 'lucide-react'

const SIDEBAR_COLLAPSED_KEY = 'katteyes_admin_sidebar_collapsed'

export function AdminLayout() {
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
  }, [])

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
```

- [ ] **Step 4: Create Source Contract `docs/contracts/web/components/layout/AdminLayout.contract.yaml`**

```yaml
# Owns top-level administration shell orchestration, layout geometry, responsive
# mobile drawer, and sidebar collapse persistence.
#
# Sidebar state is persisted under 'katteyes_admin_sidebar_collapsed' in localStorage.
# Coordinates desktop persistent sidebar and off-canvas mobile drawer via Radix Sheet.

name: admin-layout
version: 1
status: current
source: web/src/components/layout/AdminLayout.tsx

shapes:
  AdminLayout: "() -> JSX.Element"

functions:
  operations:
    handleToggleCollapse:
      signature: "() -> void"
      notes: "Toggles collapsed state and updates localStorage under 'katteyes_admin_sidebar_collapsed'."
    setMobileOpen:
      signature: "(boolean) -> void"
      notes: "Controls off-canvas mobile drawer visibility."

obligations:
  - rule: >
      Renders persistent sidebar, top header, and nested route outlet within an RTL shell.
    tested_by: "renders sidebar, header, and nested route outlet"

  - rule: >
      Persists sidebar collapse state to localStorage when toggled.
    tested_by: "persists sidebar collapse state in localStorage on toggle"

forbidden_caller_actions:
  - >
      Render independent Admin navigation or headers inside nested admin pages;
      AdminLayout provides the unified shell for all /admin routes.

tests:
  - name: "renders sidebar, header, and nested route outlet"
    checks: >
      Outlet child content, Katteyes brand identity, and user avatar are all mounted in the DOM.
  - name: "persists sidebar collapse state in localStorage on toggle"
    checks: >
      Clicking the collapse toggle writes 'true' to localStorage.
```

- [ ] **Step 5: Run tests in Docker to confirm they pass**

Run: `docker compose exec -T web npm test -- src/__tests__/components/layout/AdminLayout.test.tsx src/__tests__/contracts/source-contracts.test.ts --run`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add web/src/components/layout/AdminLayout.tsx web/src/__tests__/components/layout/AdminLayout.test.tsx docs/contracts/web/components/layout/AdminLayout.contract.yaml
git commit -m "feat(admin): refactor AdminLayout into responsive luxury shell with source contract"
```

---

### Task 5: Non-Regression & Verification Gate

**Files:**
- Modify/Verify: Full repository

- [ ] **Step 1: Run linter across the entire project in Docker**

Run: `docker compose exec -T web npm run lint`
Expected: 0 errors

- [ ] **Step 2: Run all unit and integration tests in Docker**

Run: `docker compose exec -T web npm test -- --run`
Expected: All 50+ test files and 160+ tests pass (0 failures).

- [ ] **Step 3: Run production build and type checking in Docker**

Run: `docker compose exec -T web npm run build`
Expected: `tsc -b && vite build` succeeds cleanly without any errors.

- [ ] **Step 4: Verify zero diffs on existing pages against baseline**

Run: `git diff --name-only 4044ae6fc3a36c2a8a42f1f596a4084ca6f0d862..HEAD -- web/src/pages`
Expected: Empty output (guarantees zero existing storefront/admin pages modified).

- [ ] **Step 5: Append roadmap functions to docs/codebase/roadmap/functions.md**

Append the newly created components and interfaces to `docs/codebase/roadmap/functions.md` per CLAUDE.md Rule 5.

- [ ] **Step 6: Tag milestone completion**

Run: `git tag admin-phase-1b-complete`
