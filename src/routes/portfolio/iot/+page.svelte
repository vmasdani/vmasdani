<script lang="ts">
    import DemoShell from '#lib/components/demo-shell.svelte';
    import Sparkline from '#lib/components/sparkline.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import {
        evaluateRules,
        formatHm,
        initialSim,
        parseHm,
        pushSample,
        stepSim,
        TopicBus,
        type BusMessage,
        type Metric,
        type Rule,
        type ScheduleEntry,
        type SimState,
        type ValveMode,
    } from '#lib/portfolio/iot.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { cn } from '#lib/utils.ts';
    import { BellIcon, DropIcon, LightningIcon, PauseIcon, PlayIcon, PlusIcon, ThermometerIcon, TrashIcon, WavesIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    interface Config {
        mode: ValveMode;
        schedule: ScheduleEntry[];
        rules: Rule[];
    }

    const defaults = (): Config => ({
        mode: 'auto',
        schedule: [
            { id: 's1', start: '06:00', minutes: 20, enabled: true },
            { id: 's2', start: '17:30', minutes: 15, enabled: true },
        ],
        rules: [
            { id: 'r1', metric: 'temperature', op: '>', threshold: 32 },
            { id: 'r2', metric: 'moisture', op: '<', threshold: 25 },
            { id: 'r3', metric: 'power', op: '>', threshold: 1500 },
        ],
    });

    let config = $state<Config>(defaults());

    persisted(
        'portfolio-iot',
        () => config,
        (value) => (config = value),
    );

    const bus = new TopicBus();
    let sim = $state<SimState>(initialSim());
    let playing = $state(true);
    let speed = $state('5');
    let log = $state<BusMessage[]>([]);
    let alerts = $state<{ at: string; text: string }[]>([]);
    let history = $state<Record<Metric, number[]>>({ temperature: [], humidity: [], moisture: [], power: [] });

    const metricInfo: Record<Metric, { label: string; unit: string; topic: string }> = {
        temperature: { label: 'Living room temperature', unit: '°C', topic: 'house/living/temperature' },
        humidity: { label: 'Living room humidity', unit: '%', topic: 'house/living/humidity' },
        moisture: { label: 'Garden soil moisture', unit: '%', topic: 'house/garden/moisture' },
        power: { label: 'Main meter power', unit: 'W', topic: 'house/meter/power' },
    };
    const metrics = Object.keys(metricInfo) as Metric[];
    const valveModes: ValveMode[] = ['auto', 'open', 'closed'];
    const metricIcons = { temperature: ThermometerIcon, humidity: WavesIcon, moisture: DropIcon, power: LightningIcon };
    const metricItems = metrics.map((m) => ({ value: m, label: metricInfo[m].label }));
    const breached = $derived(new Set(evaluateRules(config.rules, sim.readings).map((r) => r.id)));
    const clock = $derived(formatHm(sim.minute));
    const day = $derived(Math.floor(sim.minute / 1440) + 1);

    function tick() {
        const before = new Set(evaluateRules(config.rules, sim.readings).map((r) => r.id));
        const wasOpen = sim.valveOpen;
        sim = stepSim(sim, Number(speed), config.mode, config.schedule);
        const at = Date.now();

        for (const metric of metrics) {
            history[metric] = pushSample(history[metric], sim.readings[metric], 72);
            bus.publish(metricInfo[metric].topic, String(sim.readings[metric]), { at });
        }

        if (wasOpen !== sim.valveOpen) {
            bus.publish('house/garden/valve', sim.valveOpen ? 'open' : 'closed', { retain: true, at });
        }

        for (const rule of evaluateRules(config.rules, sim.readings)) {
            if (!before.has(rule.id)) {
                const text = `${metricInfo[rule.metric].label} ${rule.op} ${rule.threshold}${metricInfo[rule.metric].unit} (now ${sim.readings[rule.metric]})`;
                alerts = [{ at: `Day ${day} ${clock}`, text }, ...alerts].slice(0, 20);
                bus.publish('house/alerts', text, { at });
            }
        }
    }

    onMount(() => {
        // Commands arrive over the bus too, like a real MQTT device would receive them.
        const offCommands = bus.subscribe('house/garden/valve/set', (message) => {
            if (message.payload === 'auto' || message.payload === 'open' || message.payload === 'closed') {
                config.mode = message.payload;
            }
        });
        const offLog = bus.subscribe('#', (message) => (log = [message, ...log].slice(0, 40)));

        bus.publish('house/garden/valve', 'closed', { retain: true });

        for (let i = 0; i < 24; i++) {
            tick();
        }

        const timer = setInterval(() => playing && tick(), 1000);

        return () => {
            clearInterval(timer);
            offCommands();
            offLog();
        };
    });

    function addSchedule() {
        config.schedule.push({ id: crypto.randomUUID(), start: '12:00', minutes: 10, enabled: true });
    }

    function setStart(entry: ScheduleEntry, value: string) {
        try {
            parseHm(value);
            entry.start = value;
        } catch {
            // Keep the previous valid time.
        }
    }

    function addRule() {
        config.rules.push({ id: crypto.randomUUID(), metric: 'humidity', op: '>', threshold: 85 });
    }

    function reset() {
        config = defaults();
        sim = initialSim();
        alerts = [];
        history = { temperature: [], humidity: [], moisture: [], power: [] };
    }
</script>

<DemoShell slug="iot" onreset={reset}>
    {#snippet actions()}
        <Select
            bind:value={speed}
            items={[
                { value: '1', label: '1 min / s' },
                { value: '5', label: '5 min / s' },
                { value: '15', label: '15 min / s' },
                { value: '60', label: '1 h / s' },
            ]}
            aria-label="Simulation speed"
        />
        <Button variant="outline" onclick={() => (playing = !playing)} aria-label={playing ? 'Pause' : 'Play'}>
            {#if playing}<PauseIcon /> Pause{:else}<PlayIcon /> Play{/if}
        </Button>
    {/snippet}

    <div class="flex flex-wrap items-center gap-3 text-sm">
        <Badge class="font-mono">Day {day} · {clock}</Badge>
        <span class="text-muted-foreground">
            Energy today: <strong class="text-foreground tabular-nums">{(sim.energyWh / 1000).toFixed(2)} kWh</strong>
        </span>
        <span class="text-muted-foreground">Broker: in-memory, {log.length} recent messages</span>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {#each metrics as metric (metric)}
            {@const Icon = metricIcons[metric]}
            {@const alarm = config.rules.some((r) => r.metric === metric && breached.has(r.id))}
            <Card size="sm" class={cn(alarm && 'ring-destructive')}>
                <CardContent class="space-y-1">
                    <div class="flex items-center justify-between text-xs text-muted-foreground">
                        <span class="flex items-center gap-1"><Icon class="size-3.5" /> {metricInfo[metric].label}</span>
                        {#if alarm}<BellIcon class="size-3.5 text-destructive" />{/if}
                    </div>
                    <p class={cn('text-2xl font-semibold tabular-nums', alarm && 'text-destructive')}>
                        {sim.readings[metric]}<span class="ml-0.5 text-sm text-muted-foreground">{metricInfo[metric].unit}</span>
                    </p>
                    <Sparkline values={history[metric]} label="{metricInfo[metric].label} history" />
                    <p class="font-mono text-[10px] text-muted-foreground">{metricInfo[metric].topic}</p>
                </CardContent>
            </Card>
        {/each}
    </div>

    <div class="grid gap-4 lg:grid-cols-2">
        <Card>
            <CardHeader>
                <CardTitle class="flex items-center gap-2">
                    Garden valve
                    <Badge variant={sim.valveOpen ? 'default' : 'outline'}>{sim.valveOpen ? 'OPEN' : 'closed'}</Badge>
                </CardTitle>
                <CardDescription>
                    Auto follows the schedule and opens below 30% moisture (closes again at 45%, never above 70%). Buttons publish to <code>
                        house/garden/valve/set
                    </code>.
                </CardDescription>
            </CardHeader>
            <CardContent class="space-y-4">
                <div class="flex flex-wrap gap-2">
                    {#each valveModes as mode (mode)}
                        <Button
                            variant={config.mode === mode ? 'default' : 'outline'}
                            size="sm"
                            onclick={() => bus.publish('house/garden/valve/set', mode)}
                        >
                            {mode === 'auto' ? 'Auto' : mode === 'open' ? 'Force open' : 'Force closed'}
                        </Button>
                    {/each}
                </div>

                <div class="space-y-2">
                    <p class="text-sm font-medium">Watering schedule</p>
                    {#each config.schedule as entry, index (entry.id)}
                        <div class="flex items-center gap-2">
                            <Checkbox bind:checked={entry.enabled} aria-label="Enabled" />
                            <Input
                                type="time"
                                class="w-32"
                                value={entry.start}
                                onchange={(e) => setStart(entry, e.currentTarget.value)}
                                aria-label="Start time"
                            />
                            <Input
                                type="number"
                                min={1}
                                max={240}
                                class="w-20"
                                bind:value={() => entry.minutes, (v) => (entry.minutes = Math.max(1, Number(v) || 1))}
                                aria-label="Minutes"
                            />
                            <span class="text-xs text-muted-foreground">min</span>
                            <Button variant="ghost" size="icon" aria-label="Remove schedule" onclick={() => config.schedule.splice(index, 1)}>
                                <TrashIcon />
                            </Button>
                        </div>
                    {/each}
                    <Button variant="outline" size="sm" onclick={addSchedule}><PlusIcon /> Add window</Button>
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Alert rules</CardTitle>
                <CardDescription>
                    An alert fires once each time a rule starts being breached, and is published to <code>house/alerts</code>.
                </CardDescription>
            </CardHeader>
            <CardContent class="space-y-4">
                <div class="space-y-2">
                    {#each config.rules as rule, index (rule.id)}
                        <div class={cn('flex flex-wrap items-center gap-2 rounded-md p-1', breached.has(rule.id) && 'bg-destructive/10')}>
                            <Select bind:value={rule.metric} items={metricItems} class="w-52" aria-label="Metric" />
                            <Select
                                bind:value={rule.op}
                                items={[
                                    { value: '>', label: '>' },
                                    { value: '<', label: '<' },
                                ]}
                                class="w-16"
                                aria-label="Operator"
                            />
                            <Input
                                type="number"
                                class="w-24"
                                bind:value={() => rule.threshold, (v) => (rule.threshold = Number(v))}
                                aria-label="Threshold"
                            />
                            <Button variant="ghost" size="icon" aria-label="Remove rule" onclick={() => config.rules.splice(index, 1)}>
                                <TrashIcon />
                            </Button>
                        </div>
                    {/each}
                    <Button variant="outline" size="sm" onclick={addRule}><PlusIcon /> Add rule</Button>
                </div>

                <div class="space-y-1">
                    <p class="text-sm font-medium">Recent alerts</p>
                    {#each alerts.slice(0, 6) as alert, index (index)}
                        <p class="text-xs"><span class="font-mono text-muted-foreground">{alert.at}</span> {alert.text}</p>
                    {:else}
                        <p class="text-xs text-muted-foreground">No alerts yet.</p>
                    {/each}
                </div>
            </CardContent>
        </Card>
    </div>

    <Card>
        <CardHeader>
            <CardTitle>Topic log</CardTitle>
            <CardDescription>Everything on the bus, subscribed with the <code>#</code> wildcard.</CardDescription>
        </CardHeader>
        <CardContent>
            <div class="max-h-64 overflow-y-auto rounded-md bg-muted/50 p-3 font-mono text-xs">
                {#each log as message, index (index)}
                    <p class="truncate"><span class="text-primary">{message.topic}</span> {message.payload}{message.retain ? ' [retained]' : ''}</p>
                {/each}
            </div>
        </CardContent>
    </Card>
</DemoShell>
