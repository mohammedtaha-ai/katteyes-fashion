import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { DashboardKPISection } from '@/components/admin/dashboard/DashboardKPISection'
import { SalesOverviewChart } from '@/components/admin/dashboard/SalesOverviewChart'
import { OrderStatusChart } from '@/components/admin/dashboard/OrderStatusChart'
import { formatCount, formatDay } from '@/components/admin/dashboard/format'
import { adminDict } from '@/locales/admin'
import { formatCurrency } from '@/lib/utils'
import { sampleDashboardStats as stats } from '../../../fixtures/dashboard'

const t = adminDict.dashboard
const zeroTrend = stats.sales_trend.map((p) => ({ ...p, revenue: 0, orders: 0 }))

describe('DashboardKPISection', () => {
  it('renders the four figures and the new-orders badge', () => {
    render(<DashboardKPISection kpis={stats.kpis} />)

    for (const label of [t.totalRevenue, t.totalOrders, t.activeProducts, t.categories]) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    expect(screen.getByText(formatCurrency(125000))).toBeInTheDocument()
    expect(screen.getByText(formatCount(45))).toBeInTheDocument()
    expect(screen.getByText(formatCount(24))).toBeInTheDocument()
    expect(screen.getByText(`${formatCount(6)} ${t.newOrdersBadge}`)).toBeInTheDocument()
  })

  it('hides the badge when there are no new orders', () => {
    render(<DashboardKPISection kpis={{ ...stats.kpis, orders_new: 0 }} />)

    expect(screen.queryByText(new RegExp(t.newOrdersBadge))).not.toBeInTheDocument()
  })
})

describe('SalesOverviewChart', () => {
  it('draws separate revenue and orders plots', () => {
    const { container } = render(<SalesOverviewChart trend={stats.sales_trend} />)

    expect(screen.getByText(t.revenueLabel)).toBeInTheDocument()
    expect(screen.getByText(t.ordersLabel)).toBeInTheDocument()
    expect(container.querySelector('.recharts-area')).toBeInTheDocument()
    expect(container.querySelector('.recharts-line')).toBeInTheDocument()
  })

  it('shows an empty state for an all-zero trend', () => {
    const { container } = render(<SalesOverviewChart trend={zeroTrend} />)

    expect(screen.getByText(t.noSales)).toBeInTheDocument()
    expect(container.querySelector('.recharts-area')).not.toBeInTheDocument()
  })

  it('still draws when orders exist but all were cancelled', () => {
    const trend = zeroTrend.map((p, i) => (i === 3 ? { ...p, orders: 2 } : p))
    render(<SalesOverviewChart trend={trend} />)

    expect(screen.queryByText(t.noSales)).not.toBeInTheDocument()
  })
})

describe('formatDay', () => {
  it('formats a plain calendar date without shifting it', () => {
    const tz = process.env.TZ
    process.env.TZ = 'America/Los_Angeles'
    try {
      expect(formatDay('2026-10-01')).toMatch(/أكتوبر/)
      expect(formatDay('2026-10-01')).toMatch(/١(?![٠-٩])/)
    } finally {
      process.env.TZ = tz
    }
  })
})

describe('OrderStatusChart', () => {
  it('lists every status with its count', () => {
    render(<OrderStatusChart distribution={stats.status_distribution} />)

    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(5)
    expect(within(rows[2]).getByText(t.statusNames.shipped)).toBeInTheDocument()
    expect(within(rows[2]).getByText(formatCount(15))).toBeInTheDocument()
  })

  it('shows an empty state when there are no orders', () => {
    render(
      <OrderStatusChart
        distribution={{ new: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 }}
      />,
    )

    expect(screen.getByText(t.noOrders)).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })
})
