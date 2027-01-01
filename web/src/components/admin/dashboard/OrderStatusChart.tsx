import { orderStatusEnum } from '@/api/generated/types/OrderStatus'
import type { OrderStatusDistributionResource } from '@/api/generated/types/OrderStatusDistributionResource'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { adminDict } from '@/locales/admin'
import { cn } from '@/lib/utils'
import { formatCount } from './format'
import { STATUS_STYLES } from './status'

const t = adminDict.dashboard

// Horizontal bars: every status is named beside its bar, so colour is never the
// only cue, and they read right to left without extra work.
export function OrderStatusChart({
  distribution,
}: {
  distribution: OrderStatusDistributionResource
}) {
  const statuses = Object.values(orderStatusEnum)
  const max = Math.max(...statuses.map((status) => distribution[status]))

  return (
    <Card className="h-full min-w-0">
      <CardHeader>
        <CardTitle className="text-base">{t.statusDistributionTitle}</CardTitle>
        <CardDescription>{t.statusDistributionDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        {max === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">{t.noOrders}</p>
        ) : (
          <ul className="space-y-4">
            {statuses.map((status) => (
              <li key={status} className="space-y-1.5">
                <div className="flex justify-between gap-2 text-sm">
                  <span>{t.statusNames[status]}</span>
                  <span className="font-medium tabular-nums">
                    {formatCount(distribution[status])}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted" aria-hidden="true">
                  <div
                    className={cn('h-2 rounded-full', STATUS_STYLES[status].bar)}
                    style={{ width: `${(distribution[status] / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
