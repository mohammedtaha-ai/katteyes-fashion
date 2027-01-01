<?php

namespace App\Providers;

use App\Support\OpenApiExtras;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        \Illuminate\Support\Facades\RateLimiter::for('auth', function ($request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(60)->by($request->ip());
        });

        // Title and server URL come from APP_NAME / APP_URL by default; pin them
        // so the exported openapi.json is the same on every machine.
        if (class_exists(\Dedoc\Scramble\Scramble::class)) {
            \Dedoc\Scramble\Scramble::afterOpenApiGenerated(function (\Dedoc\Scramble\Support\Generator\OpenApi $openApi) {
                $openApi->info->title = 'Katteyes Fashion API';
                $openApi->servers = [\Dedoc\Scramble\Support\Generator\Server::make('/api/v1')];

                OpenApiExtras::emailIsOptionalWithToken($openApi);

                // Generated clients (web now, Flutter later) name functions after
                // operationId, so derive it from method + path:
                // GET admin/dashboard/stats -> getAdminDashboardStats.
                foreach ($openApi->paths as $path) {
                    foreach ($path->operations as $operation) {
                        OpenApiExtras::apply($operation, $path->path);
                        $operation->setOperationId(Str::camel($operation->method.' '.preg_replace('/[^A-Za-z0-9]+/', ' ', $path->path)));
                    }
                }
            });
        }
    }
}
