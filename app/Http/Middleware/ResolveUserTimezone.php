<?php

namespace App\Http\Middleware;

use App\Support\UserTimezone;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveUserTimezone
{
    /**
     * Resolve and attach the validated user IANA timezone to the request
     * without mutating the global PHP or Laravel timezone.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $request->attributes->set(
            UserTimezone::REQUEST_ATTRIBUTE,
            UserTimezone::resolve($request)
        );

        return $next($request);
    }
}
