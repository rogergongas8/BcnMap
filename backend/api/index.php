<?php

declare(strict_types=1);

// Entry point for the serverless demo on Vercel (vercel-php runtime).
// Defaults for running without Postgres, Redis or Reverb. Routing needs
// VALHALLA_ROUTE_URL pointing at a hosted Valhalla-compatible API (Stadia Maps).
// Anything set in the Vercel project settings wins over these.
$defaults = [
    'APP_ENV'              => 'production',
    'APP_DEBUG'            => 'false',
    'LOG_CHANNEL'          => 'stderr',
    'APP_CONFIG_CACHE'     => '/tmp/config.php',
    'APP_EVENTS_CACHE'     => '/tmp/events.php',
    'APP_PACKAGES_CACHE'   => '/tmp/packages.php',
    'APP_ROUTES_CACHE'     => '/tmp/routes.php',
    'APP_SERVICES_CACHE'   => '/tmp/services.php',
    'VIEW_COMPILED_PATH'   => '/tmp/storage/framework/views',
    'CACHE_STORE'          => 'file',
    'SESSION_DRIVER'       => 'array',
    'QUEUE_CONNECTION'     => 'sync',
    'BROADCAST_CONNECTION' => 'log',
    'DB_CONNECTION'        => 'sqlite',
    'DB_DATABASE'          => '/tmp/demo.sqlite',
    'GROQ_MODEL'           => 'openai/gpt-oss-120b',
];

foreach ($defaults as $key => $value) {
    if (getenv($key) === false) {
        putenv("{$key}={$value}");
        $_ENV[$key] = $_SERVER[$key] = $value;
    }
}

// The function lives at /api/index.php; without this Laravel would treat /api as
// the base URL and strip it from /api/v1/... routes.
$_SERVER['SCRIPT_NAME']     = '/index.php';
$_SERVER['PHP_SELF']        = '/index.php';
$_SERVER['SCRIPT_FILENAME'] = __DIR__ . '/../public/index.php';

require __DIR__ . '/../public/index.php';
