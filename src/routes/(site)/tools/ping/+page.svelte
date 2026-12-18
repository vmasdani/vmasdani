<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.ts';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { normalizeHost } from '#lib/dns-lookup.ts';
    import {
        createPingMeasurement,
        MAX_PACKETS,
        MAX_PROBES,
        waitForMeasurement,
        type MeasurementSummary,
        type ProbeSummary,
    } from '#lib/globalping.ts';
    import { InfoIcon, WarningOctagonIcon } from 'phosphor-svelte';

    function ms(value: number | null): string {
        return value === null ? '—' : `${value.toFixed(1)} ms`;
    }

    let host = $state('1.1.1.1');
    let location = $state('world');
    let probes = $state('3');
    let packets = $state('4');
    let loading = $state(false);
    let measurement = $state<MeasurementSummary | null>(null);
    let failure = $state<string | null>(null);
    let showRaw = $state(false);

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        const target = normalizeHost(host);

        if (!target) {
            failure = 'Enter a valid hostname or IP address.';

            return;
        }

        loading = true;
        failure = null;
        measurement = null;

        const created = await createPingMeasurement({ target, location, probes: Number(probes), packets: Number(packets) });

        if (created.failure !== null) {
            failure = created.failure;
            loading = false;

            return;
        }

        const finished = await waitForMeasurement(created.data, (summary) => (measurement = summary));

        if (finished.failure !== null) {
            failure = finished.failure;
        }

        loading = false;
    }
</script>

{#snippet probeRow(probe: ProbeSummary)}
    {@const failed = probe.status === 'failed' || (probe.received === 0 && probe.sent !== null)}
    <TableRow>
        <TableCell>
            <div class="font-medium">{[probe.city, probe.country].filter(Boolean).join(', ') || 'Unknown'}</div>
            {#if probe.resolvedAddress}
                <div class="text-xs text-muted-foreground">{probe.resolvedAddress}</div>
            {/if}
        </TableCell>
        <TableCell class="text-sm text-muted-foreground">
            {probe.network}{#if probe.asn !== null}<span class="text-xs"> (AS{probe.asn})</span>{/if}
        </TableCell>
        <TableCell class="text-right tabular-nums">{ms(probe.min)}</TableCell>
        <TableCell class="text-right font-medium tabular-nums">{ms(probe.avg)}</TableCell>
        <TableCell class="text-right tabular-nums">{ms(probe.max)}</TableCell>
        <TableCell class="text-right">
            {#if probe.status === 'in-progress'}
                <span class="text-xs text-muted-foreground">...</span>
            {:else}
                <Badge variant={failed ? 'destructive' : probe.loss ? 'secondary' : 'outline'}>
                    {probe.loss === null ? '—' : `${probe.loss}%`}
                </Badge>
            {/if}
        </TableCell>
    </TableRow>
{/snippet}

<Seo title="Ping" description="Ping any host from probes around the world and compare latency and packet loss per location." />

<div class="space-y-6">
    <div class="space-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">Online Ping</h1>
        <p class="text-sm text-muted-foreground">
            Send ICMP echo requests from Globalping probes around the world and compare latency and packet loss.
        </p>
    </div>

    <form onsubmit={submit} class="space-y-4">
        <Card>
            <CardContent class="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.5fr_auto_auto_auto] lg:items-end">
                <div class="grid gap-2">
                    <Label for="host">Host</Label>
                    <Input id="host" bind:value={host} placeholder="example.com" required />
                </div>
                <div class="grid gap-2">
                    <Label for="location">From</Label>
                    <Input id="location" bind:value={location} placeholder="world, Jakarta, Europe, AS13335..." />
                </div>
                <div class="grid gap-2">
                    <Label for="probes">Probes</Label>
                    <Input
                        id="probes"
                        type="number"
                        min={1}
                        max={MAX_PROBES}
                        value={probes}
                        oninput={(event) => (probes = event.currentTarget.value)}
                        class="w-20"
                    />
                </div>
                <div class="grid gap-2">
                    <Label for="packets">Packets</Label>
                    <Input
                        id="packets"
                        type="number"
                        min={1}
                        max={MAX_PACKETS}
                        value={packets}
                        oninput={(event) => (packets = event.currentTarget.value)}
                        class="w-20"
                    />
                </div>
                <Button type="submit" disabled={loading}>
                    {loading ? 'Pinging...' : 'Ping'}
                </Button>
            </CardContent>
        </Card>
    </form>

    <Alert>
        <InfoIcon />
        <AlertTitle>Runs on Globalping, not this site</AlertTitle>
        <AlertDescription>
            Your browser asks the free <a href="https://globalping.io" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4">
                Globalping
            </a> network to ping from its probes. Anonymous use is rate-limited per visitor IP address (roughly 250 probe tests per hour).
        </AlertDescription>
    </Alert>

    {#if failure}
        <Alert variant="destructive">
            <WarningOctagonIcon />
            <AlertTitle>Request failed</AlertTitle>
            <AlertDescription>{failure}</AlertDescription>
        </Alert>
    {/if}

    {#if measurement && measurement.probes.length > 0}
        <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={measurement.finished ? 'default' : 'secondary'}>{measurement.finished ? 'Finished' : 'Running...'}</Badge>
                <Button variant="ghost" size="sm" onclick={() => (showRaw = !showRaw)}>
                    {showRaw ? 'Hide raw output' : 'Show raw output'}
                </Button>
            </div>

            <div class="overflow-x-auto rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Probe</TableHead>
                            <TableHead>Network</TableHead>
                            <TableHead class="text-right">Min</TableHead>
                            <TableHead class="text-right">Avg</TableHead>
                            <TableHead class="text-right">Max</TableHead>
                            <TableHead class="text-right">Loss</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {#each measurement.probes as probe, index (`${probe.city}-${probe.asn}-${index}`)}
                            {@render probeRow(probe)}
                        {/each}
                    </TableBody>
                </Table>
            </div>

            {#if showRaw}
                {#each measurement.probes as probe, index (`raw-${index}`)}
                    {#if probe.rawOutput}
                        <div class="space-y-1">
                            <div class="text-xs text-muted-foreground">
                                {probe.city}, {probe.country} · {probe.network}
                            </div>
                            <pre class="overflow-x-auto rounded-md border bg-muted/50 p-4 text-xs/relaxed text-foreground"><code
                                    >{probe.rawOutput}</code
                                ></pre>
                        </div>
                    {/if}
                {/each}
            {/if}
        </div>
    {/if}
</div>
