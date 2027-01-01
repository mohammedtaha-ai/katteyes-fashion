<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DashboardStatsTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/v1/admin/dashboard/stats';

    private const CACHE_KEY = 'admin.dashboard.stats.v3';

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-10-10 14:30:00');
    }

    private function actingAsAdmin(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
    }

    private function order(string $status, float $total, string $createdAt = '2026-10-10 10:00:00'): Order
    {
        return Order::factory()->create([
            'status' => $status,
            'total' => $total,
            'created_at' => $createdAt,
        ]);
    }

    private function sell(Product $product, Order $order, int $quantity, float $price): void
    {
        OrderItem::factory()->create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'quantity' => $quantity,
            'price' => $price,
        ]);
    }

    public function test_kpis_exclude_cancelled_revenue_but_count_all_orders(): void
    {
        $categories = Category::factory()->count(3)->create();
        Product::factory()->count(2)->create(['category_id' => $categories[0]->id]);
        Product::factory()->create(['category_id' => $categories[1]->id, 'is_active' => false]);

        $this->order('new', 1000.50);
        $this->order('new', 2000.25);
        $this->order('confirmed', 500);
        $this->order('delivered', 100, '2026-01-01 00:00:00');
        $this->order('cancelled', 9999);

        $this->actingAsAdmin();

        $response = $this->getJson(self::URL)->assertOk();

        $response->assertJsonStructure([
            'data' => [
                'kpis' => ['revenue_total', 'orders_total', 'orders_new', 'products_active', 'categories_total'],
                'sales_trend' => [['date', 'revenue', 'orders']],
                'status_distribution' => ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'],
                'top_products',
                'recent_orders' => [['order_number', 'customer_name', 'total', 'currency', 'status', 'created_at']],
            ],
        ]);

        // All-time revenue, including orders older than the trend window.
        $this->assertSame(3600.75, $response->json('data.kpis.revenue_total'));
        $this->assertSame(5, $response->json('data.kpis.orders_total'));
        $this->assertSame(2, $response->json('data.kpis.orders_new'));
        $this->assertSame(2, $response->json('data.kpis.products_active'));
        $this->assertSame(3, $response->json('data.kpis.categories_total'));
    }

    public function test_status_distribution_always_lists_all_statuses(): void
    {
        $this->order('new', 10);
        $this->order('shipped', 10);
        $this->order('shipped', 10);

        $this->actingAsAdmin();

        $this->assertSame(
            ['new' => 1, 'confirmed' => 0, 'shipped' => 2, 'delivered' => 0, 'cancelled' => 0],
            $this->getJson(self::URL)->assertOk()->json('data.status_distribution'),
        );
    }

    public function test_sales_trend_covers_last_30_days_zero_filled_and_oldest_first(): void
    {
        $this->order('new', 100, '2026-09-10 20:59:59');       // one second before the window (Aden 09-10)
        $this->order('new', 200, '2026-09-10 21:00:00');       // first second of the window (Aden 09-11)
        $this->order('confirmed', 300, '2026-10-09 21:00:00'); // today in Yemen
        $this->order('new', 50.5, '2026-10-10 14:00:00');      // today
        $this->order('cancelled', 999, '2026-10-10 12:00:00'); // counted as order, not revenue

        $this->actingAsAdmin();

        $trend = $this->getJson(self::URL)->assertOk()->json('data.sales_trend');

        $this->assertCount(30, $trend);
        $this->assertSame('2026-09-11', $trend[0]['date']);
        $this->assertSame('2026-10-10', $trend[29]['date']);

        $dates = array_column($trend, 'date');
        $sorted = $dates;
        sort($sorted);
        $this->assertSame($sorted, $dates);
        $this->assertCount(30, array_unique($dates));

        $this->assertEquals(200, $trend[0]['revenue']);
        $this->assertSame(1, $trend[0]['orders']);
        $this->assertEquals(0, $trend[1]['revenue']);
        $this->assertSame(0, $trend[1]['orders']);
        $this->assertEquals(350.5, $trend[29]['revenue']);
        $this->assertSame(3, $trend[29]['orders']);
        $this->assertEquals(550.5, array_sum(array_column($trend, 'revenue')));
    }

    public function test_sales_trend_splits_days_at_yemen_midnight(): void
    {
        $this->order('new', 10, '2026-10-08 20:59:59');       // 23:59:59 on 10-08 in Yemen
        $this->order('new', 20, '2026-10-08 21:00:00');       // 00:00:00 on 10-09 in Yemen
        $this->order('cancelled', 40, '2026-10-08 21:00:00'); // counted, no revenue

        $this->actingAsAdmin();

        $trend = collect($this->getJson(self::URL)->assertOk()->json('data.sales_trend'))->keyBy('date');

        $this->assertEquals(10, $trend['2026-10-08']['revenue']);
        $this->assertSame(1, $trend['2026-10-08']['orders']);
        $this->assertEquals(20, $trend['2026-10-09']['revenue']);
        $this->assertSame(2, $trend['2026-10-09']['orders']);
    }

    public function test_sales_trend_today_is_the_yemen_date_after_21_utc(): void
    {
        $this->travelTo('2026-10-10 21:30:00'); // 00:30 on 10-11 in Yemen

        $this->order('new', 100, '2026-09-11 20:59:59'); // Aden 09-11, just outside the window
        $this->order('new', 200, '2026-09-11 21:00:00'); // Aden 09-12, first day
        $this->order('new', 300, '2026-10-10 21:15:00'); // Aden 10-11, today

        $this->actingAsAdmin();

        $trend = $this->getJson(self::URL)->assertOk()->json('data.sales_trend');

        $this->assertCount(30, $trend);
        $this->assertSame('2026-09-12', $trend[0]['date']);
        $this->assertSame('2026-10-11', $trend[29]['date']);
        $this->assertEquals(200, $trend[0]['revenue']);
        $this->assertEquals(300, $trend[29]['revenue']);
        $this->assertSame(1, $trend[29]['orders']);
        $this->assertEquals(500, array_sum(array_column($trend, 'revenue')));
    }

    public function test_top_products_ranks_five_by_quantity_excluding_cancelled(): void
    {
        $products = Product::factory()->count(6)->create();
        $sale = $this->order('delivered', 1);
        $cancelled = $this->order('cancelled', 1);

        foreach ([3, 9, 1, 7, 5, 2] as $i => $quantity) {
            $this->sell($products[$i], $sale, $quantity, 100);
        }
        // Second line for the same product adds to both quantity and revenue.
        $this->sell($products[0], $this->order('new', 1), 5, 150.5);
        $this->sell($products[2], $cancelled, 50, 100);

        $this->actingAsAdmin();

        $top = $this->getJson(self::URL)->assertOk()->json('data.top_products');

        $this->assertSame(
            [$products[1]->id, $products[0]->id, $products[3]->id, $products[4]->id, $products[5]->id],
            array_column($top, 'id'),
        );
        $this->assertSame([9, 8, 7, 5, 2], array_column($top, 'total_sold'));
        $this->assertSame($products[0]->name, $top[1]['name']);
        $this->assertEquals(1052.5, $top[1]['revenue']);
    }

    public function test_top_products_keeps_a_soft_deleted_product_that_was_sold(): void
    {
        $product = Product::factory()->create(['name' => 'Velvet Dress']);
        $this->sell($product, $this->order('new', 400), 2, 200);
        $product->delete();

        $this->actingAsAdmin();

        $top = $this->getJson(self::URL)->assertOk()->json('data.top_products');

        $this->assertCount(1, $top);
        $this->assertSame($product->id, $top[0]['id']);
        $this->assertSame('Velvet Dress', $top[0]['name']);
        $this->assertSame(2, $top[0]['total_sold']);
        $this->assertEquals(400, $top[0]['revenue']);
    }

    public function test_recent_orders_returns_latest_five_newest_first(): void
    {
        $orders = [];
        // Created out of chronological order so id order cannot satisfy the assertion.
        foreach ([3, 6, 1, 5, 2, 4] as $day) {
            $orders[$day] = $this->order('new', 1000 + $day, "2026-10-0{$day} 08:15:00");
        }

        $this->actingAsAdmin();

        $recent = $this->getJson(self::URL)->assertOk()->json('data.recent_orders');

        $this->assertSame(
            array_map(fn (int $day) => $orders[$day]->order_number, [6, 5, 4, 3, 2]),
            array_column($recent, 'order_number'),
        );
        $this->assertSame($orders[6]->customer_name, $recent[0]['customer_name']);
        $this->assertEquals(1006, $recent[0]['total']);
        $this->assertIsNotString($recent[0]['total']);
        $this->assertSame('YER', $recent[0]['currency']);
        $this->assertSame('new', $recent[0]['status']);
        $this->assertSame('2026-10-06T08:15:00Z', $recent[0]['created_at']);
    }

    public function test_empty_database_returns_zeros_and_empty_lists(): void
    {
        $this->actingAsAdmin();

        $data = $this->getJson(self::URL)->assertOk()->json('data');

        $this->assertEquals(0, $data['kpis']['revenue_total']);
        $this->assertSame(0, $data['kpis']['orders_total']);
        $this->assertCount(30, $data['sales_trend']);
        $this->assertSame([], $data['top_products']);
        $this->assertSame([], $data['recent_orders']);
    }

    public function test_stats_are_cached_as_plain_data_for_60_seconds(): void
    {
        $this->order('new', 100);
        // An entry in the old flat shape must never be served.
        Cache::put('admin.dashboard.stats', ['orders_new' => 99], 300);

        $this->actingAsAdmin();

        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.kpis.orders_total', 1);

        $cached = Cache::get(self::CACHE_KEY);
        $this->assertIsArray($cached);
        array_walk_recursive($cached, fn ($value) => $this->assertFalse(is_object($value)));

        $this->order('new', 100);
        $this->travel(59)->seconds();
        $this->getJson(self::URL)->assertJsonPath('data.kpis.orders_total', 1);

        $this->travel(2)->seconds();
        $this->getJson(self::URL)->assertJsonPath('data.kpis.orders_total', 2);
    }

    public function test_unauthenticated_user_cannot_access_dashboard_stats(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
    }

    public function test_non_admin_user_cannot_access_dashboard_stats(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'customer']));

        $this->getJson(self::URL)->assertForbidden();
    }
}
