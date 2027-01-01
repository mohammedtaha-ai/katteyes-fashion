<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * For public routes that behave differently for a signed-in customer. Without a
 * token the request stays a guest. A token that is invalid or expired gets 401:
 * treating it as a guest would create an order the customer can never see.
 */
class OptionalSanctumAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->bearerToken() !== null) {
            if (! Auth::guard('sanctum')->check()) {
                throw new AuthenticationException;
            }

            Auth::shouldUse('sanctum');
        }

        return $next($request);
    }
}
