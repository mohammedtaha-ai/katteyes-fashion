<?php

use Dedoc\Scramble\Http\Middleware\RestrictedDocsAccess;

// Scramble is a dev dependency. Production installs with --no-dev, so this file
// must not touch its classes when the package is absent.
if (! class_exists(\Dedoc\Scramble\Scramble::class)) {
    return [];
}

/*
 * Only the values that differ from the package defaults are listed.
 * The spec is committed as openapi.json, so nothing here may depend on .env.
 */
return [
    // Paths in the spec are relative to this prefix, like the web client's baseURL.
    'api_path' => 'api/v1',

    'export_path' => 'openapi.json',

    'info' => [
        'version' => '1.0.0',
        'description' => '',
    ],

    'servers' => ['API' => 'api/v1'],

    'dev_tools' => [
        'enabled' => false,
    ],

    // /docs/api and /docs/api.json are refused outside the local environment
    // unless a `viewApiDocs` gate says otherwise (none is defined).
    'middleware' => [
        'web',
        RestrictedDocsAccess::class,
    ],

    'security_strategy' => [
        \Dedoc\Scramble\SecurityDocumentation\MiddlewareAuthSecurityStrategy::class,
        [
            'middleware' => ['auth', 'auth:*'],
            'scheme' => \Dedoc\Scramble\Support\Generator\SecurityScheme::http('bearer'),
        ],
    ],
];
