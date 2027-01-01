import { RefreshCw } from 'lucide-react'
import { DashboardKPISection } from '@/components/admin/dashboard/DashboardKPISection'
import { OrderStatusChart } from '@/components/admin/dashboard/OrderStatusChart'
import { RecentOrdersTable } from '@/components/admin/dashboard/RecentOrdersTable'
import { SalesOverviewChart } from '@/components/admin/dashboard/SalesOverviewChart'
import { TopProductsWidget } from '@/components/admin/dashboard/TopProductsWidget'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { adminDict } from '@/locales/admin'
import { cn } from '@/lib/utils'
import { useAdminDashboardStats } from '@/queries/use-dashboard'

const t = adminDict.dashboard

function DashboardSkeleton() {
  return (
    <div role="status" aria-label={t.loading} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  )
}

export function AdminDashboardPage() {
  const { data, isPending, isFetching, refetch } = useAdminDashboardStats()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t.title}</h1>
          <p className="text-sm text-muted-foreground">{t.subtitle}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={cn(isFetching && 'animate-spin')} aria-hidden="true" />
          {t.refreshBtn}
        </Button>
      </div>

      {isPending ? (
        <DashboardSkeleton />
      ) : !data ? (
        // A failed background refresh keeps the last figures on screen instead.
        <Card role="alert">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="font-semibold">{t.errorTitle}</p>
            <p className="text-sm text-muted-foreground">{t.errorDesc}</p>
            <Button onClick={() => refetch()} disabled={isFetching}>
              {t.retry}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <DashboardKPISection kpis={data.kpis} />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <SalesOverviewChart trend={data.sales_trend} />
            </div>
            <OrderStatusChart distribution={data.status_distribution} />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <RecentOrdersTable orders={data.recent_orders} />
            </div>
            <TopProductsWidget products={data.top_products} />
          </div>
        </>
      )}
    </div>
  )
}
