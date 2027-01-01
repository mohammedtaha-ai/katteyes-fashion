<?php

namespace Tests\Feature\Mobile;

use App\Actions\CreateOrderAction;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

/**
 * Backend behaviour the mobile app relies on. Every signed-in request uses a real
 * bearer token: Sanctum::actingAs would set the user on every guard and hide the
 * difference between public and protected routes.
 */
class MobileApiSupportTest extends TestCase
{
    use RefreshDatabase;

    private const ORDERS = '/api/v1/orders';

    /** A fresh request as this token (or as a guest); guards cache their user. */
    private function asToken(?string $token): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $token === null ? $this : $this->withToken($token);
    }

    private function customer(): array
    {
        $user = User::factory()->create(['role' => 'customer']);

        return [$user, $user->createToken('t')->plainTextToken];
    }

    private function payload(Product $product, array $overrides = []): array
    {
        return array_merge([
            'items' => [['product_id' => $product->id, 'color' => 'أسود', 'size' => 'M', 'quantity' => 2]],
            'customer_name' => 'سارة',
            'customer_address' => 'صنعاء',
        ], $overrides);
    }

    // ---- bearer token on the public order routes ----

    public function test_order_with_bearer_token_belongs_to_the_user(): void
    {
        [$user, $token] = $this->customer();

        $number = $this->asToken($token)
            ->postJson(self::ORDERS, $this->payload(Product::factory()->create()))
            ->assertCreated()
            ->json('data.order_number');

        $order = Order::where('order_number', $number)->firstOrFail();
        $this->assertSame($user->id, $order->user_id);
        $this->assertSame($user->email, $order->customer_email);

        $this->asToken($token)->getJson('/api/v1/my/orders')
            ->assertOk()->assertJsonPath('data.0.order_number', $number);
    }

    public function test_guest_order_still_requires_email(): void
    {
        $this->asToken(null)
            ->postJson(self::ORDERS, $this->payload(Product::factory()->create()))
            ->assertStatus(422)
            ->assertJsonPath('errors.customer_email.0', 'البريد مطلوب للطلبات بدون حساب');
    }

    public function test_guest_with_email_can_still_order(): void
    {
        $this->asToken(null)
            ->postJson(self::ORDERS, $this->payload(Product::factory()->create(), ['customer_email' => 'g@example.com']))
            ->assertCreated();

        $this->assertNull(Order::sole()->user_id);
    }

    public function test_order_lookup_with_bearer_token_works_for_owner_and_404s_for_others(): void
    {
        [$owner, $token] = $this->customer();
        [, $otherToken] = $this->customer();
        $order = Order::factory()->create(['user_id' => $owner->id]);
        $url = self::ORDERS.'/'.$order->order_number;

        $this->asToken($token)->getJson($url)->assertOk()->assertJsonPath('data.order_number', $order->order_number);
        $this->asToken($otherToken)->getJson($url)->assertNotFound();
        $this->asToken(null)->getJson($url)->assertNotFound();
    }

    public function test_invalid_or_expired_token_gets_401_and_creates_no_order(): void
    {
        [$user, $revoked] = $this->customer();
        $user->tokens()->delete();
        $expired = $user->createToken('t', ['*'], now()->subMinute())->plainTextToken;
        $product = Product::factory()->create();
        $order = Order::factory()->create(['customer_email' => 'g@example.com']);

        foreach (['garbage', $revoked, $expired] as $token) {
            // Even with an email, so it cannot fall through to a guest order.
            $this->asToken($token)
                ->postJson(self::ORDERS, $this->payload($product, ['customer_email' => 'g@example.com']))
                ->assertUnauthorized();
            $this->asToken($token)
                ->getJson(self::ORDERS.'/'.$order->order_number.'?email=g@example.com')
                ->assertUnauthorized();
        }

        $this->assertSame(1, Order::count());
    }

    // ---- client_reference ----

    public function test_repeated_client_reference_returns_the_same_order(): void
    {
        [, $token] = $this->customer();
        $payload = $this->payload(Product::factory()->create(), ['client_reference' => (string) Str::uuid()]);

        $first = $this->asToken($token)->postJson(self::ORDERS, $payload)->assertCreated()->json('data');
        $second = $this->asToken($token)->postJson(self::ORDERS, $payload)->assertCreated()->json('data');

        $this->assertSame($first, $second);
        $this->assertSame(1, Order::count());
        $this->assertSame(1, DB::table('order_items')->count());
    }

    public function test_repeated_reference_returns_the_stored_order_unchanged(): void
    {
        $product = Product::factory()->create();
        $payload = $this->payload($product, [
            'client_reference' => (string) Str::uuid(),
            'customer_email' => 'g@example.com',
        ]);
        $first = $this->asToken(null)->postJson(self::ORDERS, $payload)->assertCreated()->json('data');

        // The cart changed and the product was disabled before the retry arrived.
        $product->update(['is_active' => false]);
        $payload['items'][0]['quantity'] = 9;

        $second = $this->asToken(null)->postJson(self::ORDERS, $payload)->assertCreated()->json('data');

        $this->assertSame($first, $second);
        $this->assertSame(2, DB::table('order_items')->value('quantity'));
    }

    public function test_client_reference_of_another_customer_is_not_disclosed(): void
    {
        [, $token] = $this->customer();
        [, $otherToken] = $this->customer();
        $product = Product::factory()->create();
        $reference = (string) Str::uuid();
        $this->asToken($token)
            ->postJson(self::ORDERS, $this->payload($product, ['client_reference' => $reference]))
            ->assertCreated();

        $attempts = [
            [$otherToken, []],
            [null, ['customer_email' => 'someone@example.com']],
        ];
        foreach ($attempts as [$as, $extra]) {
            $response = $this->asToken($as)
                ->postJson(self::ORDERS, $this->payload($product, ['client_reference' => $reference] + $extra))
                ->assertStatus(422)
                ->assertJsonValidationErrors('client_reference');
            $this->assertNull($response->json('data'));
            $this->assertStringNotContainsString('ORD-', $response->getContent());
        }

        $this->assertSame(1, Order::count());
    }

    public function test_guest_reference_is_matched_by_email(): void
    {
        $payload = $this->payload(Product::factory()->create(), [
            'client_reference' => (string) Str::uuid(),
            'customer_email' => 'g@example.com',
        ]);
        $this->asToken(null)->postJson(self::ORDERS, $payload)->assertCreated();

        $this->asToken(null)
            ->postJson(self::ORDERS, ['customer_email' => 'x@example.com'] + $payload)
            ->assertStatus(422);
        $this->assertSame(1, Order::count());
    }

    public function test_losing_the_unique_key_race_returns_the_stored_order(): void
    {
        $payload = $this->payload(Product::factory()->create(), [
            'client_reference' => (string) Str::uuid(),
            'customer_email' => 'g@example.com',
        ]);
        $first = $this->asToken(null)->postJson(self::ORDERS, $payload)->assertCreated()->json('data.order_number');

        // A second request that looked before the first one committed.
        $this->app->bind(CreateOrderAction::class, fn ($app) => new class(...array_map($app->make(...), [
            \App\Services\OrderNumberGenerator::class,
            \App\Services\WhatsAppMessageBuilder::class,
        ])) extends CreateOrderAction
        {
            private bool $missed = false;

            protected function findByReference(?string $reference): ?Order
            {
                if (! $this->missed) {
                    $this->missed = true;

                    return null;
                }

                return parent::findByReference($reference);
            }
        });

        $this->asToken(null)->postJson(self::ORDERS, $payload)
            ->assertCreated()->assertJsonPath('data.order_number', $first);
        $this->assertSame(1, Order::count());
        $this->assertSame(1, DB::table('order_items')->count());
    }

    public function test_orders_without_a_reference_are_not_deduplicated(): void
    {
        $payload = $this->payload(Product::factory()->create(), ['customer_email' => 'g@example.com']);

        $this->asToken(null)->postJson(self::ORDERS, $payload)->assertCreated();
        $this->asToken(null)->postJson(self::ORDERS, $payload)->assertCreated();

        $this->assertSame(2, Order::count());
    }

    // ---- products ----

    public function test_inactive_product_is_rejected(): void
    {
        $active = Product::factory()->create();
        $inactive = Product::factory()->create(['is_active' => false]);
        $payload = $this->payload($active, ['customer_email' => 'g@example.com']);
        $payload['items'][] = ['product_id' => $inactive->id] + $payload['items'][0];

        $this->asToken(null)->postJson(self::ORDERS, $payload)
            ->assertStatus(422)
            ->assertJsonPath('errors', ['items.1.product_id' => ['أحد المنتجات غير متوفر']]);
        $this->assertSame(0, Order::count());
    }

    public function test_the_same_product_may_appear_on_two_lines(): void
    {
        $product = Product::factory()->create(['price' => 100]);
        $payload = $this->payload($product, ['customer_email' => 'g@example.com']);
        $payload['items'][] = ['size' => 'L', 'quantity' => 1] + $payload['items'][0];

        $this->asToken(null)->postJson(self::ORDERS, $payload)
            ->assertCreated()
            ->assertJsonCount(2, 'data.items')
            ->assertJsonPath('data.total', 300);
    }

    public function test_products_sort_newest_orders_by_created_at_then_id_desc(): void
    {
        $a = Product::factory()->create(['created_at' => '2026-01-02 00:00:00']);
        $b = Product::factory()->create(['created_at' => '2026-01-03 00:00:00']);
        $c = Product::factory()->create(['created_at' => '2026-01-01 00:00:00']);
        $d = Product::factory()->create(['created_at' => '2026-01-02 00:00:00']);

        $ids = fn (string $query) => $this->getJson('/api/v1/products'.$query)->assertOk()->json('data.*.id');

        $this->assertSame([$b->id, $d->id, $a->id, $c->id], $ids('?sort=newest'));
        // Without `sort` the order is the database's, as before.
        $this->assertSame([$a->id, $b->id, $c->id, $d->id], $ids(''));
    }

    // ---- category images ----

    public function test_category_image_is_newest_active_product_image_or_null(): void
    {
        $category = Category::factory()->create(['sort_order' => 1]);
        $empty = Category::factory()->create(['sort_order' => 2]);

        $add = function (string $createdAt, array $attributes, array $images) use ($category) {
            $product = Product::factory()->create(
                ['category_id' => $category->id, 'created_at' => $createdAt] + $attributes,
            );
            foreach ($images as $order => $path) {
                $product->images()->create(['path' => $path, 'sort_order' => $order]);
            }

            return $product;
        };
        $add('2026-01-01', [], [0 => 'products/old.webp']);
        $newest = $add('2026-01-02', [], [1 => 'products/second.webp', 0 => 'products/cover.webp']);
        $add('2026-01-03', [], []);
        $add('2026-01-04', ['is_active' => false], [0 => 'products/inactive.webp']);
        $add('2026-01-05', [], [0 => 'products/deleted.webp'])->delete();

        $data = $this->getJson('/api/v1/categories')->assertOk()->json('data');

        $this->assertSame([$category->id, $empty->id], array_column($data, 'id'));
        // Same absolute URL as the product's own images.
        $this->assertSame(
            $this->getJson('/api/v1/products/'.$newest->slug)->json('data.images.0.url'),
            $data[0]['image_url'],
        );
        $this->assertStringEndsWith('products/cover.webp', $data[0]['image_url']);
        $this->assertArrayHasKey('image_url', $data[1]);
        $this->assertNull($data[1]['image_url']);
    }

    public function test_category_images_do_not_add_queries_per_category(): void
    {
        $count = function (): int {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $this->getJson('/api/v1/categories')->assertOk();

            return count(DB::getQueryLog());
        };
        $addCategory = function () {
            Product::factory()->create()->images()->create(['path' => 'products/a.webp', 'sort_order' => 0]);
        };

        $addCategory();
        $one = $count();
        $addCategory();
        $addCategory();
        $addCategory();

        $this->assertSame($one, $count());
    }

    // ---- account deletion ----

    public function test_account_deletion_requires_correct_password(): void
    {
        [$user, $token] = $this->customer();

        foreach ([[], ['password' => 'wrong-password']] as $body) {
            $this->asToken($token)->deleteJson('/api/v1/auth/account', $body)
                ->assertStatus(422)->assertJsonValidationErrors('password');
        }

        $this->assertModelExists($user);
        $this->assertSame(1, $user->tokens()->count());
    }

    public function test_account_deletion_removes_user_and_tokens_but_keeps_orders(): void
    {
        [$user, $token] = $this->customer();
        $other = $user->createToken('second')->plainTextToken;
        $order = Order::factory()->create(['user_id' => $user->id, 'customer_name' => 'سارة']);

        $this->asToken($token)->deleteJson('/api/v1/auth/account', ['password' => 'password'])
            ->assertNoContent();

        $this->assertModelMissing($user);
        $this->assertSame(0, DB::table('personal_access_tokens')->count());
        $this->assertNull($order->refresh()->user_id);
        $this->assertSame('سارة', $order->customer_name);
        $this->asToken($other)->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_admin_cannot_delete_own_account_here(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $token = $admin->createToken('t')->plainTextToken;

        $this->asToken($token)->deleteJson('/api/v1/auth/account', ['password' => 'password'])
            ->assertForbidden();

        $this->assertModelExists($admin);
    }

    public function test_account_deletion_requires_a_token_and_is_throttled(): void
    {
        $this->deleteJson('/api/v1/auth/account', ['password' => 'x'])->assertUnauthorized();

        [, $token] = $this->customer();
        $this->asToken($token)->deleteJson('/api/v1/auth/account', ['password' => 'x'])
            ->assertHeader('X-RateLimit-Limit', 60);
    }

    public function test_logout_returns_an_empty_204(): void
    {
        [, $token] = $this->customer();

        $response = $this->asToken($token)->postJson('/api/v1/auth/logout')->assertNoContent();

        $this->assertSame('', $response->getContent());
    }
}
