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
