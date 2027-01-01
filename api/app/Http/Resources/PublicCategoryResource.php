<?php

namespace App\Http\Resources;

/** Storefront category: adds the image the public list selects for it. */
class PublicCategoryResource extends CategoryResource
{
    public function toArray($request): array
    {
        return [
            ...parent::toArray($request),
            /** @var string|null */
            'image_url' => $this->image_path === null ? null : ProductImageResource::urlFor($this->image_path),
        ];
    }
}
