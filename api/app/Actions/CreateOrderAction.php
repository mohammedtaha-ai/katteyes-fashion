<?php

namespace App\Actions;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\OrderNumberGenerator;
use App\Services\WhatsAppMessageBuilder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreateOrderAction
{
    public function __construct(
        private OrderNumberGenerator $numbers,
        private WhatsAppMessageBuilder $messages,
    ) {}

    public function execute(array $data, ?Request $request = null): Order
    {
        $user = $request?->user();

        // Spec §7.4: separate cart-empty vs missing-product vs missing-email with exact strings
        if (empty($data['items'])) {
            throw ValidationException::withMessages(['items' => ['لا يمكن إرسال طلب فارغ']]);
        }

        // A retry gets the stored order back before any product check, since a
        // product may have been disabled after that order was placed.
        $reference = isset($data['client_reference']) ? strtolower($data['client_reference']) : null;

        if ($stored = $this->findByReference($reference)) {
            return $this->replay($stored, $data, $user);
        }

        $productIds = collect($data['items'])->pluck('product_id')->all();
        $products = Product::whereIn('id', $productIds)
            ->with('options')
            ->get()
            ->keyBy('id');

        foreach ($data['items'] as $idx => $item) {
            if (! ($products[$item['product_id']] ?? null)?->is_active) {
                throw ValidationException::withMessages([
                    "items.{$idx}.product_id" => ['أحد المنتجات غير متوفر'],
                ]);
            }
        }

        // Per-item color/size validation
        foreach ($data['items'] as $idx => $item) {
            $p = $products[$item['product_id']];
            $validColors = $p->options->where('type', 'color')->pluck('value');
            $validSizes  = $p->options->where('type', 'size')->pluck('value');
            if ($validColors->isNotEmpty() && ! $validColors->contains($item['color'])) {
                throw ValidationException::withMessages([
                    "items.{$idx}.color" => ['خيار اللون/المقاس غير صالح'],
                ]);
            }
            if ($validSizes->isNotEmpty() && ! $validSizes->contains($item['size'])) {
                throw ValidationException::withMessages([
                    "items.{$idx}.size" => ['خيار اللون/المقاس غير صالح'],
                ]);
            }
        }

        // Guest + no email (only if user not auth'd and no email supplied)
        if (! $user && empty($data['customer_email'])) {
            throw ValidationException::withMessages([
                'customer_email' => ['البريد مطلوب للطلبات بدون حساب'],
            ]);
        }

        try {
            return $this->store($data, $reference, $user, $products);
        } catch (UniqueConstraintViolationException $e) {
            // A concurrent request with the same reference committed first. The
            // transaction is already rolled back, so its order can be read here.
            if ($stored = $this->findByReference($reference)) {
                return $this->replay($stored, $data, $user);
            }

            throw $e;
        }
    }

    protected function findByReference(?string $reference): ?Order
    {
        return $reference === null ? null : Order::where('client_reference', $reference)->first();
    }

    /**
     * The stored order, unchanged, but only for whoever placed it: the same
     * account, or for guests the same email.
     */
    private function replay(Order $order, array $data, ?User $user): Order
    {
        $isOwner = $user
            ? $order->user_id === $user->id
            : $order->user_id === null
                && strcasecmp((string) $order->customer_email, $data['customer_email'] ?? '') === 0;

        if (! $isOwner) {
            throw ValidationException::withMessages([
                'client_reference' => ['رقم مرجع الطلب مستخدم مسبقاً'],
            ]);
        }

        return $order->load('items');
    }

    private function store(array $data, ?string $reference, ?User $user, Collection $products): Order
    {
        return DB::transaction(function () use ($data, $reference, $user, $products) {
            $total = 0;
            foreach ($data['items'] as $it) {
                $total += $products[$it['product_id']]->price * $it['quantity'];
            }

            $order = Order::create([
                'order_number'    => $this->numbers->generate(),
                'client_reference'=> $reference,
                'user_id'         => $user?->id,
                'status'          => 'new',
                'customer_name'   => $data['customer_name'],
                'customer_email'  => $data['customer_email'] ?? $user?->email,
                'customer_address'=> $data['customer_address'],
                'customer_notes'  => $data['customer_notes'] ?? null,
                'subtotal'        => $total,
                'total'           => $total,
                'currency'        => 'YER',
            ]);

            foreach ($data['items'] as $it) {
                $p = $products[$it['product_id']];
                $order->items()->create([
                    'product_id'   => $p->id,
                    'product_name' => $p->name,
                    'price'        => $p->price,
                    'color'        => $it['color'],
                    'size'         => $it['size'],
                    'quantity'     => $it['quantity'],
                ]);
            }

            return $order->load('items');
        });
    }
}