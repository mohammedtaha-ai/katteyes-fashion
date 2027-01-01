<?php

namespace App\Http\Resources\Dashboard;

use App\Enums\OrderStatus;
use Illuminate\Http\Resources\Json\JsonResource;

/** `created_at` is an ISO 8601 instant in UTC. */
class RecentOrderResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            /** @var string */
            'order_number' => $this->resource['order_number'],
            /** @var string */
            'customer_name' => $this->resource['customer_name'],
            /** @var float */
            'total' => $this->resource['total'],
            /** @var string */
            'currency' => $this->resource['currency'],
            /** @var OrderStatus */
            'status' => $this->resource['status'],
            /**
             * @var string
             *
             * @format date-time
             */
            'created_at' => $this->resource['created_at'],
        ];
    }
}
