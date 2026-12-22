<?php

namespace App\Http\Middleware;

use App\Support\UserTimezone;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveUserTimezone
{
    /**
     * Memvalidasi dan menyematkan timezone IANA pengguna ke atribut request
     * tanpa mengubah timezone global PHP atau Laravel.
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
