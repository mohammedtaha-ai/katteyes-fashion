import type { TopProductResource } from '@/api/generated/types/TopProductResource'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { adminDict } from '@/locales/admin'
import { cn, formatCurrency } from '@/lib/utils'
import { formatCount } from './format'

const t = adminDict.dashboard

export function TopProductsWidget({ products }: { products: TopProductResource[] }) {
  return (
    <Card className="h-full min-w-0">
      <CardHeader>
        <CardTitle className="text-base">{t.topProductsTitle}</CardTitle>
        <CardDescription>{t.topProductsDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t.noTopProducts}</p>
        ) : (
          <ol className="space-y-4">
            {products.map((product, index) => (
              <li key={product.id} className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                    index < 3 ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground',
                  )}
                  title={t.rank}
                >
                  {formatCount(index + 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {`${formatCount(product.total_sold)} ${t.unitsSold}`}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-medium">
                  {formatCurrency(product.revenue)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
