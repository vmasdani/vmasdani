<script lang="ts">
    import DonutChart from '#lib/components/donut-chart.svelte';
    import Sparkline from '#lib/components/sparkline.svelte';
    import StatCard from '#lib/components/stat-card.svelte';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { CIRCUIT_LABELS, type Circuit } from '#lib/portfolio/iot.ts';
    import { iot, metricInfo, metrics } from '#lib/portfolio/iot-store.svelte.ts';
    import { cn } from '#lib/utils.ts';
    import { BellIcon, DropIcon, LightningIcon, ThermometerIcon, WavesIcon } from 'phosphor-svelte';

    const icons = { temperature: ThermometerIcon, humidity: WavesIcon, moisture: DropIcon, power: LightningIcon };
    const breached = $derived(iot.breached);

    const circuits = $derived(
        (Object.keys(CIRCUIT_LABELS) as Circuit[]).map((circuit) => ({ label: CIRCUIT_LABELS[circuit], value: iot.sim.circuitsWh?.[circuit] ?? 0 })),
    );
    const kwh = (wh: number) => `${(wh / 1000).toFixed(2)} kWh`;
</script>

<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <StatCard label="Simulated time" value="Day {iot.day} · {iot.clock}" />
    <StatCard label="Energy today" value="{(iot.sim.energyWh / 1000).toFixed(2)} kWh" tone="primary" />
    <StatCard label="Garden valve" value={iot.sim.valveOpen ? 'Open' : 'Closed'} hint="Mode: {iot.config.mode}" />
    <StatCard label="Active alerts" value={String(breached.size)} tone={breached.size > 0 ? 'bad' : 'good'} />
</div>

<div class="grid gap-3 sm:grid-cols-2">
    {#each metrics as metric (metric)}
        {@const Icon = icons[metric]}
        {@const alarm = iot.config.rules.some((r) => r.metric === metric && breached.has(r.id))}
        <Card class={cn(alarm && 'ring-2 ring-destructive')}>
            <CardContent class="space-y-2">
                <div class="flex items-center justify-between text-muted-foreground">
                    <span class="flex items-center gap-1.5"><Icon class="size-4" /> {metricInfo[metric].label}</span>
                    {#if alarm}<BellIcon class="size-4 text-destructive" />{/if}
                </div>
                <p class={cn('text-3xl font-semibold tabular-nums', alarm && 'text-destructive')}>
                    {iot.sim.readings[metric]}<span class="ml-1 text-base text-muted-foreground">{metricInfo[metric].unit}</span>
                </p>
                <Sparkline values={iot.history[metric]} label="{metricInfo[metric].label} history" />
                <p class="font-mono text-[11px] text-muted-foreground">{metricInfo[metric].topic}</p>
            </CardContent>
        </Card>
    {/each}
</div>

<Card>
    <CardHeader>
        <CardTitle>Energy by circuit, today</CardTitle>
        <CardDescription>
            Split from the sub-meters on <span class="font-mono">house/energy/#</span>; resets at midnight (simulated time).
        </CardDescription>
    </CardHeader>
    <CardContent>
        <DonutChart entries={circuits} format={kwh} centerLabel="Today" ariaLabel="Energy used today by circuit" />
    </CardContent>
</Card>
