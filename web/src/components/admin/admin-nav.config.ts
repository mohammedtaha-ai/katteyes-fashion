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
    const isSubRouteLeaf = i === segments.length - 1 && segments.length > 2
    const title = (adminDict.breadcrumbs as Record<string, string>)[seg] || seg

    const item: BreadcrumbItemData = { title }
    if (!isSubRouteLeaf && seg !== 'new') {
      item.to = currentPath
    }

    breadcrumbs.push(item)
  }

  return breadcrumbs
}
