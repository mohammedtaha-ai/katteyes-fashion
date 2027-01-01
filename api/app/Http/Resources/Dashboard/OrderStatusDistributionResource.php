<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Resources\Json\JsonResource;

/** Order count per status; every status is present. */
class OrderStatusDistributionResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            /** @var int */
            'new' => $this->resource['new'],
            /** @var int */
            'confirmed' => $this->resource['confirmed'],
            /** @var int */
            'shipped' => $this->resource['shipped'],
            /** @var int */
            'delivered' => $this->resource['delivered'],
            /** @var int */
            'cancelled' => $this->resource['cancelled'],
        ];
    }
}
