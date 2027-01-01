<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicCategoryResource;
use App\Models\Category;
use App\Models\ProductImage;

class CategoryController extends Controller
{
    public function index()
    {
        $cats = Category::where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            // One query for all categories: the cover image of the newest active
            // product that has one.
            ->addSelect([
                'image_path' => ProductImage::query()
                    ->select('product_images.path')
                    ->join('products', 'products.id', '=', 'product_images.product_id')
                    ->whereColumn('products.category_id', 'categories.id')
                    ->where('products.is_active', true)
                    ->whereNull('products.deleted_at')
                    ->orderByDesc('products.created_at')
                    ->orderByDesc('products.id')
                    ->orderBy('product_images.sort_order')
                    ->orderBy('product_images.id')
                    ->limit(1),
            ])
            ->get();

        return PublicCategoryResource::collection($cats);
    }
}