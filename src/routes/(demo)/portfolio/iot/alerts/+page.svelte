<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { iot, metricInfo, metrics } from '#lib/portfolio/iot-store.svelte.ts';
    import { cn } from '#lib/utils.ts';
    import { PlusIcon, TrashIcon } from 'phosphor-svelte';

    const metricItems = metrics.map((m) => ({ value: m, label: metricInfo[m].label }));
    const ops = [
        { value: '>', label: '>' },
        { value: '<', label: '<' },
    ];
    const breached = $derived(iot.breached);
</script>

<div class="grid gap-4 lg:grid-cols-2">
    <Card>
        <CardHeader>
            <CardTitle>Rules</CardTitle>
            <CardDescription>
                An alert fires once each time a rule starts being breached and is published to <code>house/alerts</code>.
            </CardDescription>
        </CardHeader>
        <CardContent class="space-y-2">
            {#each iot.config.rules as rule, index (rule.id)}
                <div class={cn('flex flex-wrap items-center gap-2 rounded-xl p-1.5', breached.has(rule.id) && 'bg-destructive/10')}>
                    <Select bind:value={rule.metric} items={metricItems} class="w-52" aria-label="Metric" />
                    <Select bind:value={rule.op} items={ops} class="w-16" aria-label="Operator" />
                    <Input type="number" class="w-24" bind:value={() => rule.threshold, (v) => (rule.threshold = Number(v))} aria-label="Threshold" />
                    <span class="text-xs text-muted-foreground">{metricInfo[rule.metric].unit}</span>
                    <Button variant="ghost" size="icon" aria-label="Remove rule" onclick={() => iot.config.rules.splice(index, 1)}>
                        <TrashIcon />
                    </Button>
                </div>
            {/each}
            <Button
                variant="outline"
                size="sm"
                onclick={() => iot.config.rules.push({ id: crypto.randomUUID(), metric: 'humidity', op: '>', threshold: 85 })}
            >
                <PlusIcon /> Add rule
            </Button>
        </CardContent>
    </Card>

    <Card>
        <CardHeader><CardTitle>Alert history</CardTitle></CardHeader>
        <CardContent class="space-y-1.5">
            {#each iot.alerts as alert, index (index)}
                <p class="text-sm"><span class="font-mono text-xs text-muted-foreground">{alert.at}</span> {alert.text}</p>
            {:else}
                <p class="text-muted-foreground">No alerts yet.</p>
            {/each}
        </CardContent>
    </Card>
</div>
