<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Resources\Json\JsonResource;

/** All-time headline figures. */
class DashboardKpisResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            /** @var float */
            'revenue_total' => $this->resource['revenue_total'],
            /** @var int */
            'orders_total' => $this->resource['orders_total'],
            /** @var int */
            'orders_new' => $this->resource['orders_new'],
            /** @var int */
            'products_active' => $this->resource['products_active'],
            /** @var int */
            'categories_total' => $this->resource['categories_total'],
        ];
    }
}
