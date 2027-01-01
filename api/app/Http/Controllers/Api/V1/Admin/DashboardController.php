<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\Dashboard\DashboardStatsResource;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /** Bump the version whenever the cached shape changes. */
    private const CACHE_KEY = 'admin.dashboard.stats.v3';

    private const CACHE_SECONDS = 60;

    private const TREND_DAYS = 30;

    /** Days in the sales trend are Yemen calendar days. Timestamps stay in UTC. */
    private const BUSINESS_TIMEZONE = 'Asia/Aden';

    private const LIST_LIMIT = 5;

    public function stats(): DashboardStatsResource
    {
        $data = Cache::remember(self::CACHE_KEY, self::CACHE_SECONDS, function () {
            $distribution = $this->statusDistribution();

            return [
                'kpis' => [
                    'revenue_total' => $this->money(Order::where('status', '!=', 'cancelled')->sum('total')),
                    'orders_total' => array_sum($distribution),
                    'orders_new' => $distribution['new'],
                    'products_active' => Product::where('is_active', true)->count(),
                    'categories_total' => Category::count(),
                ],
                'sales_trend' => $this->salesTrend(),
                'status_distribution' => $distribution,
                'top_products' => $this->topProducts(),
                'recent_orders' => $this->recentOrders(),
            ];
        });

        return new DashboardStatsResource($data);
    }

    /** @return array<string, int> every status, zero when it has no orders */
    private function statusDistribution(): array
    {
        $counts = Order::query()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $distribution = [];
        foreach (OrderStatus::cases() as $status) {
            $distribution[$status->value] = (int) ($counts[$status->value] ?? 0);
        }

        return $distribution;
    }

    /**
     * One entry per Yemen calendar day, oldest first, ending today. `orders`
     * counts every order placed that day; `revenue` leaves out cancelled ones.
     */
    private function salesTrend(): array
    {
        $today = now(self::BUSINESS_TIMEZONE)->startOfDay();
        $start = $today->copy()->subDays(self::TREND_DAYS - 1);
        $day = $this->localDateSql($today->utcOffset());

        $days = Order::query()
            ->selectRaw("{$day} as day")
            ->selectRaw("SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END) as revenue")
            ->selectRaw('COUNT(*) as orders')
            ->whereBetween('created_at', [$start->copy()->utc(), $today->copy()->endOfDay()->utc()])
            ->groupByRaw($day)
            ->toBase()
            ->get()
            ->keyBy('day');

        $trend = [];
        for ($offset = 0; $offset < self::TREND_DAYS; $offset++) {
            $date = $start->copy()->addDays($offset)->toDateString();
            $trend[] = [
                'date' => $date,
                'revenue' => $this->money($days[$date]->revenue ?? 0),
                'orders' => (int) ($days[$date]->orders ?? 0),
            ];
        }

        return $trend;
    }

    /**
     * SQL for the local date of `created_at`. A fixed offset (Yemen has no DST)
     * avoids depending on MySQL's timezone tables.
     */
    private function localDateSql(int $offsetMinutes): string
    {
        return DB::connection()->getDriverName() === 'sqlite'
            ? "DATE(created_at, '{$offsetMinutes} minutes')"
            : "DATE(created_at + INTERVAL {$offsetMinutes} MINUTE)";
    }

    /**
     * Best sellers by quantity. The join ignores the soft-delete scope, so a
     * product removed after being sold keeps its place and name.
     */
    private function topProducts(): array
    {
        return OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->where('orders.status', '!=', 'cancelled')
            ->select('products.id', 'products.name')
            ->selectRaw('SUM(order_items.quantity) as total_sold')
            ->selectRaw('SUM(order_items.price * order_items.quantity) as revenue')
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('total_sold')
            ->orderByDesc('revenue')
            ->orderBy('products.id')
            ->limit(self::LIST_LIMIT)
            ->toBase()
            ->get()
            ->map(fn (object $row) => [
                'id' => (int) $row->id,
                'name' => $row->name,
                'total_sold' => (int) $row->total_sold,
                'revenue' => $this->money($row->revenue),
            ])
            ->all();
    }

    private function recentOrders(): array
    {
        return Order::query()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(self::LIST_LIMIT)
            ->get()
            ->map(fn (Order $order) => [
                'order_number' => $order->order_number,
                'customer_name' => $order->customer_name,
                'total' => $this->money($order->total),
                'currency' => $order->currency,
                'status' => $order->status,
                'created_at' => $order->created_at->toIso8601ZuluString(),
            ])
            ->all();
    }

    /** Database sums and decimal casts arrive as strings; emit JSON numbers. */
    private function money(mixed $value): float
    {
        return round((float) $value, 2);
    }
}
