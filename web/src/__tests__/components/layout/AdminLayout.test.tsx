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
