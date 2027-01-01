import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AdminSidebar, AdminSidebarNavContent } from '@/components/admin/AdminSidebar'
import { adminDict } from '@/locales/admin'
import { adminNavGroups } from '@/components/admin/admin-nav.config'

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

    // In collapsed mode, textual group titles are hidden from sidebar body
    expect(screen.queryByText(adminDict.navGroups.commerce)).not.toBeInTheDocument()
    // Brand mark is still rendered with accessible label
    expect(screen.getByLabelText(`${adminDict.brand.name} ${adminDict.brand.panelSubtitle}`)).toBeInTheDocument()
  })

  it('triggers onToggleCollapse when collapse button is clicked', () => {
    const handleToggle = vi.fn()
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminSidebar collapsed={false} onToggleCollapse={handleToggle} />
      </MemoryRouter>
    )

    const toggleButton = screen.getByLabelText(adminDict.header.collapseSidebar)
    fireEvent.click(toggleButton)
    expect(handleToggle).toHaveBeenCalledTimes(1)
  })

  it('displays correct toggle aria-label when collapsed', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminSidebar collapsed={true} onToggleCollapse={() => {}} />
      </MemoryRouter>
    )

    expect(screen.getByLabelText(adminDict.header.expandSidebar)).toBeInTheDocument()
  })

  it('renders AdminSidebarNavContent with onItemClick callback invocation', () => {
    const handleItemClick = vi.fn()
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminSidebarNavContent groups={adminNavGroups} onItemClick={handleItemClick} />
      </MemoryRouter>
    )

    const productLink = screen.getByText(adminDict.navItems.products)
    fireEvent.click(productLink)
    expect(handleItemClick).toHaveBeenCalledTimes(1)
  })
})
