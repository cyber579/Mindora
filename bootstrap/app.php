<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Percayai proxy internal jaringan Docker bridge (mencakup mindora_prod_net 172.21.0.0/16)
        // agar header X-Forwarded-Proto & X-Forwarded-For dari Cloudflare Tunnel -> Nginx dikenali.
        $middleware->trustProxies(at: ['172.16.0.0/12']);

        $middleware->redirectGuestsTo(function (Request $request) {
            return ($request->is('api/*') || $request->expectsJson()) ? null : '/';
        });
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
