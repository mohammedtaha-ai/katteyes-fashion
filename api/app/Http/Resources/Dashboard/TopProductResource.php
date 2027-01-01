<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Resources\Json\JsonResource;

/** A best seller by quantity. */
class TopProductResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            /** @var int */
            'id' => $this->resource['id'],
            /** @var string */
            'name' => $this->resource['name'],
            /** @var int */
            'total_sold' => $this->resource['total_sold'],
            /** @var float */
            'revenue' => $this->resource['revenue'],
        ];
    }
}
