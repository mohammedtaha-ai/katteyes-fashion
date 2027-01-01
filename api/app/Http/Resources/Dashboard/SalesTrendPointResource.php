<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Resources\Json\JsonResource;

/** One Yemen calendar day; `date` is Y-m-d with no time or zone. */
class SalesTrendPointResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            /**
             * @var string
             *
             * @format date
             */
            'date' => $this->resource['date'],
            /** @var float */
            'revenue' => $this->resource['revenue'],
            /** @var int */
            'orders' => $this->resource['orders'],
        ];
    }
}
