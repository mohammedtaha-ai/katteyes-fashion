import type { DashboardStatsResource } from '@/api/generated/types/DashboardStatsResource'

export const sampleDashboardStats: DashboardStatsResource = {
  kpis: {
    revenue_total: 125000,
    orders_total: 45,
    orders_new: 6,
    products_active: 24,
    categories_total: 8,
  },
  sales_trend: Array.from({ length: 30 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 8, 11 + i)).toISOString().slice(0, 10),
    revenue: i === 29 ? 12000 : 0,
    orders: i === 29 ? 3 : 0,
  })),
  status_distribution: { new: 6, confirmed: 12, shipped: 15, delivered: 10, cancelled: 2 },
  top_products: [
    { id: 1, name: 'فستان سهرة مخملي', total_sold: 18, revenue: 63000 },
    { id: 2, name: 'عباية مطرزة', total_sold: 7, revenue: 21000 },
  ],
  recent_orders: [
    {
      order_number: 'ORD-2026-000068',
      customer_name: 'سارة أحمد',
      total: 3500,
      currency: 'YER',
      status: 'new',
      // 00:30 on 11 October in Yemen.
      created_at: '2026-10-10T21:30:00Z',
    },
  ],
}
