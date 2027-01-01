import { Area, AreaChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import type { SalesTrendPointResource } from '@/api/generated/types/SalesTrendPointResource'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { adminDict } from '@/locales/admin'
import { formatCurrency } from '@/lib/utils'
import { formatCompact, formatCount, formatDay } from './format'

const t = adminDict.dashboard

const chartConfig = {
  revenue: { label: t.revenueLabel, color: 'hsl(var(--primary))' },
  orders: { label: t.ordersLabel, color: 'hsl(var(--info))' },
}

// Time runs right to left, as Arabic readers expect, so the value axis sits on
// the right. The SVG itself stays LTR to keep Recharts' text anchoring correct.
const xAxisProps = {
  dataKey: 'date',
  reversed: true,
  tickLine: false,
  axisLine: false,
  minTickGap: 24,
  tickFormatter: formatDay,
} as const

const yAxisProps = {
  orientation: 'right',
  width: 56,
  tickLine: false,
  axisLine: false,
} as const

const tooltip = (key: 'revenue' | 'orders', format: (value: number) => string) => (
  <ChartTooltip
    content={
      <ChartTooltipContent
        labelFormatter={(date) => formatDay(String(date))}
        formatter={(value) => (
          <span dir="rtl" className="flex w-full justify-between gap-3">
            <span className="text-muted-foreground">{chartConfig[key].label}</span>
            <span className="font-medium">{format(Number(value))}</span>
          </span>
        )}
      />
    }
  />
)

export function SalesOverviewChart({ trend }: { trend: SalesTrendPointResource[] }) {
  const isEmpty = trend.every((point) => point.orders === 0 && point.revenue === 0)

  return (
    <Card className="h-full min-w-0">
      <CardHeader>
        <CardTitle className="text-base">{t.salesOverviewTitle}</CardTitle>
        <CardDescription>{t.salesOverviewDesc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isEmpty ? (
          <p className="py-16 text-center text-sm text-muted-foreground">{t.noSales}</p>
        ) : (
          // Two plots rather than two y-axes: money and order counts differ in scale.
          <>
            <div>
              <h4 className="mb-2 text-sm font-medium">{t.revenueLabel}</h4>
              <div dir="ltr">
                <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
                  <AreaChart data={trend}>
                    <defs>
                      <linearGradient id="dashboard-revenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-revenue)" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="var(--color-revenue)" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} />
                    <XAxis {...xAxisProps} />
                    <YAxis {...yAxisProps} tickFormatter={formatCompact} />
                    {tooltip('revenue', (value) => formatCurrency(value))}
                    <Area
                      dataKey="revenue"
                      type="monotoneX"
                      stroke="var(--color-revenue)"
                      strokeWidth={2}
                      fill="url(#dashboard-revenue)"
                    />
                  </AreaChart>
                </ChartContainer>
              </div>
            </div>
            <div>
              <h4 className="mb-2 text-sm font-medium">{t.ordersLabel}</h4>
              <div dir="ltr">
                <ChartContainer config={chartConfig} className="aspect-auto h-32 w-full">
                  <LineChart data={trend}>
                    <CartesianGrid vertical={false} />
                    <XAxis {...xAxisProps} />
                    <YAxis {...yAxisProps} allowDecimals={false} tickFormatter={formatCount} />
                    {tooltip('orders', formatCount)}
                    <Line
                      dataKey="orders"
                      type="monotoneX"
                      stroke="var(--color-orders)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ChartContainer>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
