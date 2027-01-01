import { describe, it, expect, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { delay, http, HttpResponse } from 'msw'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AppRoutes } from '@/routes'
import { useAuthStore } from '@/stores/auth-store'
import { adminDict } from '@/locales/admin'
import { server } from '../../mocks/server'
import { sampleDashboardStats } from '../../fixtures/dashboard'

const t = adminDict.dashboard
const STATS = '*/api/v1/admin/dashboard/stats'

function renderWith(ui: React.ReactNode, path = '/admin') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AdminDashboardPage', () => {
  afterEach(() => useAuthStore.getState().clear())

  it('shows a loading skeleton while the stats are pending', () => {
    server.use(http.get(STATS, () => delay('infinite')))

    renderWith(<AdminDashboardPage />)

    expect(screen.getByRole('status', { name: t.loading })).toBeInTheDocument()
  })

  it('renders every section once the stats arrive', async () => {
    renderWith(<AdminDashboardPage />)

    expect(await screen.findByText(t.totalRevenue)).toBeInTheDocument()
    for (const heading of [
      t.title,
      t.salesOverviewTitle,
      t.statusDistributionTitle,
      t.recentOrdersTitle,
      t.topProductsTitle,
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    }
    expect(screen.queryByRole('status', { name: t.loading })).not.toBeInTheDocument()
  })

  it('offers a retry after a failure and recovers', async () => {
    server.use(http.get(STATS, () => new HttpResponse(null, { status: 500 }), { once: true }))
    renderWith(<AdminDashboardPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(t.errorTitle)
    await userEvent.click(screen.getByRole('button', { name: t.retry }))

    expect(await screen.findByText(t.totalRevenue)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('refetches from the refresh button', async () => {
    renderWith(<AdminDashboardPage />)
    await screen.findByText(t.totalRevenue)

    server.use(
      http.get(STATS, () =>
        HttpResponse.json({
          data: {
            ...sampleDashboardStats,
            top_products: [{ id: 9, name: 'منتج جديد', total_sold: 1, revenue: 1 }],
          },
        }),
      ),
    )
    await userEvent.click(screen.getByRole('button', { name: t.refreshBtn }))

    expect(await screen.findByText('منتج جديد')).toBeInTheDocument()
  })

  it('is what /admin shows, with no redirect to products', async () => {
    useAuthStore.getState().setAuth({
      token: 'tok',
      user: { id: 1, name: 'a', email: 'a@b.c', role: 'admin' },
    })

    renderWith(<AppRoutes />)

    expect(await screen.findByRole('heading', { name: t.title })).toBeInTheDocument()
  })
})
