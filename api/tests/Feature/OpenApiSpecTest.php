<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

/**
 * Keeps the committed openapi.json in step with the code. Scramble reads column
 * types from the database, so it runs here against the migrated test database.
 *
 * Set OPENAPI_UPDATE=1 to rewrite the file (scripts/generate-api.sh does).
 */
class OpenApiSpecTest extends TestCase
{
    use RefreshDatabase;

    public function test_committed_openapi_document_is_current(): void
    {
        $target = base_path('openapi.json');
        $fresh = tempnam(sys_get_temp_dir(), 'openapi');

        $this->assertSame(0, Artisan::call('scramble:export', ['--path' => $fresh]));

        $generated = file_get_contents($fresh)."\n";
        unlink($fresh);

        if (getenv('OPENAPI_UPDATE')) {
            file_put_contents($target, $generated);
        }

        $this->assertFileExists($target);
        $this->assertSame(
            str_replace("\r\n", "\n", file_get_contents($target)),
            $generated,
            'openapi.json is out of date. Run scripts/generate-api.sh and commit the result.',
        );
    }

    public function test_docs_are_not_exposed_outside_local(): void
    {
        $this->app['env'] = 'production';

        $this->get('/docs/api')->assertForbidden();
        $this->get('/docs/api.json')->assertForbidden();
    }
}
