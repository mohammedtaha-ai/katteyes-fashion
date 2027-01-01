<?php

namespace App\Http\Resources\Dashboard;

use Illuminate\Http\Resources\Json\JsonResource;

/** Response of GET /admin/dashboard/stats. */
class DashboardStatsResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'kpis' => new DashboardKpisResource($this->resource['kpis']),
            'sales_trend' => SalesTrendPointResource::collection($this->resource['sales_trend']),
            'status_distribution' => new OrderStatusDistributionResource($this->resource['status_distribution']),
            'top_products' => TopProductResource::collection($this->resource['top_products']),
            'recent_orders' => RecentOrderResource::collection($this->resource['recent_orders']),
        ];
    }
}
