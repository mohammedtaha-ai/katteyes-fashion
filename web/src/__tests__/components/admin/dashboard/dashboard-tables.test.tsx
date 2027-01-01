import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { TopProductsWidget } from '@/components/admin/dashboard/TopProductsWidget'
import { RecentOrdersTable } from '@/components/admin/dashboard/RecentOrdersTable'
import { formatCount, formatDateTime } from '@/components/admin/dashboard/format'
import { adminDict } from '@/locales/admin'
import { formatCurrency } from '@/lib/utils'
import { sampleDashboardStats as stats } from '../../../fixtures/dashboard'

const t = adminDict.dashboard

describe('TopProductsWidget', () => {
  it('ranks products with units sold and revenue', () => {
    render(<TopProductsWidget products={stats.top_products} />)

    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(within(rows[0]).getByText(formatCount(1))).toBeInTheDocument()
    expect(within(rows[0]).getByText('فستان سهرة مخملي')).toBeInTheDocument()
    expect(within(rows[0]).getByText(`${formatCount(18)} ${t.unitsSold}`)).toBeInTheDocument()
    expect(within(rows[0]).getByText(formatCurrency(63000))).toBeInTheDocument()
  })

  it('shows an empty state', () => {
    render(<TopProductsWidget products={[]} />)

    expect(screen.getByText(t.noTopProducts)).toBeInTheDocument()
  })
})

describe('RecentOrdersTable', () => {
  const renderTable = (orders = stats.recent_orders) =>
    render(
      <MemoryRouter>
        <RecentOrdersTable orders={orders} />
      </MemoryRouter>,
    )

  it('renders each order with its status, Yemen time and links', () => {
    renderTable()

    expect(screen.getByText('سارة أحمد')).toBeInTheDocument()
    expect(screen.getByText(t.statusNames.new)).toBeInTheDocument()
    expect(screen.getByText(formatCurrency(3500, 'YER'))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'ORD-2026-000068' })).toHaveAttribute(
      'href',
      '/admin/orders/ORD-2026-000068',
    )
    expect(screen.getByRole('link', { name: t.viewAll })).toHaveAttribute('href', '/admin/orders')
  })

  it('shows times in Yemen time', () => {
    // 21:30 UTC on the 10th is 00:30 on the 11th in Yemen.
    const shown = formatDateTime('2026-10-10T21:30:00Z')
    expect(shown).toMatch(/١١/)
    expect(shown).toMatch(/١٢:٣٠/)

    renderTable()
    expect(screen.getByText(shown)).toBeInTheDocument()
  })

  it('shows an empty state', () => {
    renderTable([])

    expect(screen.getByText(t.noRecentOrders)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
