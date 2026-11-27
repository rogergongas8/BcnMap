<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        channels: __DIR__.'/../routes/channels.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(prepend: [
            \Illuminate\Http\Middleware\HandleCors::class,
        ]);
        $middleware->throttleApi('120,1');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();

// On Vercel only /tmp is writable.
if (getenv('VERCEL')) {
    $storage = '/tmp/storage';
    foreach (['framework/cache/data', 'framework/views', 'framework/sessions', 'logs'] as $dir) {
        @mkdir("{$storage}/{$dir}", 0777, true);
    }
    $app->useStoragePath($storage);
}

return $app;
