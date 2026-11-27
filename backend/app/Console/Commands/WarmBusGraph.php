<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\BusRouter;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class WarmBusGraph extends Command
{
    protected $signature   = 'bus:warm-graph {--snapshot : Also write the graph to resources/data/bus-graph.json}';
    protected $description = 'Build and cache the bus stop routing graph from TMB API (runs ~20 s, cached 24 h)';

    public function handle(): int
    {
        $this->info('Building bus routing graph from TMB API…');
        $start  = microtime(true);
        $router = new BusRouter();
        $router->buildAndCache();

        $elapsed = round(microtime(true) - $start, 1);

        if ($this->option('snapshot')) {
            $graph = Cache::get('bus:router:graph');
            if (empty($graph['stopMap'])) {
                $this->error('Graph is empty; snapshot not written.');
                return self::FAILURE;
            }
            @mkdir(dirname(base_path(BusRouter::SNAPSHOT_PATH)), 0775, true);
            file_put_contents(base_path(BusRouter::SNAPSHOT_PATH), json_encode($graph));
            $this->info('Snapshot written to ' . BusRouter::SNAPSHOT_PATH);
        }
        $this->info("Done in {$elapsed}s — graph ready for bus routing.");

        return self::SUCCESS;
    }
}
