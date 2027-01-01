<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class ProductImageResource extends JsonResource
{
    /** Public URL of a stored image path; absolute URLs pass through. */
    public static function urlFor(string $path, ?string $disk = null): string
    {
        return (str_starts_with($path, 'http://') || str_starts_with($path, 'https://'))
            ? $path
            : Storage::disk($disk ?? config('filesystems.default'))->url($path);
    }

    public function toArray($request): array
    {
        $disk = $this->resource->product?->disk ?? config('filesystems.default');

        $url = self::urlFor($this->path, $disk);

        return [
            'id'         => $this->id,
            'url'        => $url,
            'sort_order' => (int) $this->sort_order,
        ];
    }
}