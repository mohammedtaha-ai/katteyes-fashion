import type { OrderStatus } from '@/api/generated/types/OrderStatus'
import type { BadgeProps } from '@/components/ui/badge'

/** One colour per status, shared by the badges and the distribution bars. */
export const STATUS_STYLES: Record<
  OrderStatus,
  { badge: BadgeProps['variant']; bar: string }
> = {
  new: { badge: 'default', bar: 'bg-primary' },
  confirmed: { badge: 'secondary', bar: 'bg-muted-foreground' },
  shipped: { badge: 'info', bar: 'bg-info' },
  delivered: { badge: 'success', bar: 'bg-success' },
  cancelled: { badge: 'destructive', bar: 'bg-destructive' },
}
