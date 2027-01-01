import { Link } from 'react-router-dom'
import type { RecentOrderResource } from '@/api/generated/types/RecentOrderResource'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { adminDict } from '@/locales/admin'
import { formatCurrency } from '@/lib/utils'
import { formatDateTime } from './format'
import { STATUS_STYLES } from './status'

const t = adminDict.dashboard

export function RecentOrdersTable({ orders }: { orders: RecentOrderResource[] }) {
  return (
    <Card className="h-full min-w-0">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-base">{t.recentOrdersTitle}</CardTitle>
          <CardDescription>{t.recentOrdersDesc}</CardDescription>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/orders">{t.viewAll}</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t.noRecentOrders}</p>
        ) : (
          // The table scrolls inside the card on narrow screens.
          <Table className="whitespace-nowrap">
            <TableHeader>
              <TableRow>
                <TableHead>{t.orderNumber}</TableHead>
                <TableHead>{t.customer}</TableHead>
                <TableHead>{t.status}</TableHead>
                <TableHead>{t.total}</TableHead>
                <TableHead>{t.date}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.order_number}>
                  <TableCell>
                    <Link
                      to={`/admin/orders/${order.order_number}`}
                      title={t.viewOrder}
                      className="font-medium underline underline-offset-4"
                      dir="ltr"
                    >
                      {order.order_number}
                    </Link>
                  </TableCell>
                  <TableCell>{order.customer_name}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_STYLES[order.status].badge}>
                      {t.statusNames[order.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatCurrency(order.total, order.currency)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateTime(order.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
