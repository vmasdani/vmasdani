<script lang="ts">
    import Sparkline from '#lib/components/sparkline.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { parseHm, type ScheduleEntry, type ValveMode } from '#lib/portfolio/iot.ts';
    import { iot } from '#lib/portfolio/iot-store.svelte.ts';
    import { DropIcon, PlusIcon, TrashIcon } from 'phosphor-svelte';

    const modes: { value: ValveMode; label: string }[] = [
        { value: 'auto', label: 'Auto' },
        { value: 'open', label: 'Force open' },
        { value: 'closed', label: 'Force closed' },
    ];

    function setStart(entry: ScheduleEntry, value: string) {
        try {
            parseHm(value);
            entry.start = value;
        } catch {
            // Keep the previous valid time.
        }
    }
</script>

<div class="grid gap-4 lg:grid-cols-2">
    <Card>
        <CardHeader>
            <CardTitle class="flex items-center gap-2">
                <DropIcon class="size-5 text-primary" weight="fill" />
                Valve
                <Badge variant={iot.sim.valveOpen ? 'default' : 'outline'}>{iot.sim.valveOpen ? 'OPEN' : 'closed'}</Badge>
            </CardTitle>
            <CardDescription>
                Auto follows the schedule and opens below 30% soil moisture (closes again at 45%, never above 70%). Buttons publish to <code>
                    house/garden/valve/set
                </code>.
            </CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
            <div class="flex flex-wrap gap-2">
                {#each modes as mode (mode.value)}
                    <Button variant={iot.config.mode === mode.value ? 'default' : 'outline'} onclick={() => iot.command(mode.value)}>
                        {mode.label}
                    </Button>
                {/each}
            </div>
            <div>
                <p class="text-muted-foreground">Soil moisture</p>
                <p class="text-3xl font-semibold tabular-nums">{iot.sim.readings.moisture}%</p>
                <Sparkline values={iot.history.moisture} label="Soil moisture history" />
            </div>
        </CardContent>
    </Card>

    <Card>
        <CardHeader>
            <CardTitle>Watering schedule</CardTitle>
            <CardDescription>Windows may cross midnight. Saved in this browser.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-2">
            {#each iot.config.schedule as entry, index (entry.id)}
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
                    <Button variant="ghost" size="icon" aria-label="Remove window" onclick={() => iot.config.schedule.splice(index, 1)}>
                        <TrashIcon />
                    </Button>
                </div>
            {/each}
            <Button
                variant="outline"
                size="sm"
                onclick={() => iot.config.schedule.push({ id: crypto.randomUUID(), start: '12:00', minutes: 10, enabled: true })}
            >
                <PlusIcon /> Add window
            </Button>
        </CardContent>
    </Card>
</div>
