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

  it('handles logout and clears auth store', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminHeader onOpenMobileNav={() => {}} />
      </MemoryRouter>
    )

    const avatarBtn = screen.getByLabelText(adminDict.header.userMenu)
    await user.click(avatarBtn)

    const logoutBtn = screen.getByText(adminDict.header.logout)
    await user.click(logoutBtn)

    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().token).toBeNull()
  })
})
