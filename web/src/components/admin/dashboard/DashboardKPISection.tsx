import { Coins, FolderTree, Package, ShoppingCart } from 'lucide-react'
import type { DashboardKpisResource } from '@/api/generated/types/DashboardKpisResource'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { adminDict } from '@/locales/admin'
import { formatCurrency } from '@/lib/utils'
import { formatCount } from './format'

const t = adminDict.dashboard

export function DashboardKPISection({ kpis }: { kpis: DashboardKpisResource }) {
  const cards = [
    { label: t.totalRevenue, value: formatCurrency(kpis.revenue_total), icon: Coins },
    {
      label: t.totalOrders,
      value: formatCount(kpis.orders_total),
      icon: ShoppingCart,
      badge: kpis.orders_new > 0 ? `${formatCount(kpis.orders_new)} ${t.newOrdersBadge}` : null,
    },
    { label: t.activeProducts, value: formatCount(kpis.products_active), icon: Package },
    { label: t.categories, value: formatCount(kpis.categories_total), icon: FolderTree },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, badge }) => (
        <Card key={label}>
          <CardContent className="flex items-start justify-between gap-3 p-5">
            <div className="min-w-0 space-y-1">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="break-words text-xl font-bold xl:text-2xl">{value}</p>
              {badge && <Badge variant="warning">{badge}</Badge>}
            </div>
            <span className="shrink-0 rounded-xl bg-primary/10 p-2.5 text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
