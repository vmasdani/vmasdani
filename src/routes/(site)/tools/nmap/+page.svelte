<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.ts';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { isIPv4, normalizeHost, resolveIPv4 } from '#lib/dns-lookup.ts';
    import { lookupInternetDb, serviceName, type InternetDbReport } from '#lib/port-scan.ts';
    import { InfoIcon, WarningOctagonIcon } from 'phosphor-svelte';

    type ScanState = { kind: 'idle' } | { kind: 'found'; host: string; report: InternetDbReport } | { kind: 'none'; host: string; ip: string };

    let host = $state('scanme.nmap.org');
    let loading = $state(false);
    let scan = $state<ScanState>({ kind: 'idle' });
    let failure = $state<string | null>(null);

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        const target = normalizeHost(host);

        if (!target) {
            failure = 'Enter a valid hostname or IPv4 address.';

            return;
        }

        loading = true;
        failure = null;
        scan = { kind: 'idle' };

        try {
            const [ip] = isIPv4(target) ? [target] : await resolveIPv4(target);

            if (!ip) {
                failure = `${target} has no IPv4 (A) record to look up.`;

                return;
            }

            const outcome = await lookupInternetDb(ip);

            if (outcome.kind === 'error') {
                failure = outcome.message;
            } else if (outcome.kind === 'none') {
                scan = { kind: 'none', host: target, ip };
            } else {
                scan = { kind: 'found', host: target, report: outcome.report };
            }
        } finally {
            loading = false;
        }
    }
</script>

{#snippet listCard(title: string, items: string[], danger = false)}
    <Card>
        <CardContent class="space-y-2">
            <div class="text-xs text-muted-foreground">{title}</div>
            {#if items.length === 0}
                <div class="text-sm">—</div>
            {:else}
                <div class="flex flex-wrap gap-1.5">
                    {#each items as item (item)}
                        <Badge variant={danger ? 'destructive' : 'secondary'} class="max-w-full truncate">
                            {item}
                        </Badge>
                    {/each}
                </div>
            {/if}
        </CardContent>
    </Card>
{/snippet}

{#snippet reportView(reportHost: string, report: InternetDbReport)}
    <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-2 text-sm">
            <Badge>{report.ports.length} open</Badge>
            <span class="font-medium">{reportHost}</span>
            {#if reportHost !== report.ip}
                <span class="text-muted-foreground">({report.ip})</span>
            {/if}
            {#each report.tags as tag (tag)}
                <Badge variant="secondary">
                    {tag}
                </Badge>
            {/each}
        </div>

        {#if report.ports.length > 0}
            <div class="overflow-x-auto rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Port</TableHead>
                            <TableHead>State</TableHead>
                            <TableHead>Common service</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {#each report.ports as port (port)}
                            <TableRow>
                                <TableCell class="font-medium tabular-nums">{port}</TableCell>
                                <TableCell>
                                    <Badge variant="outline">open</Badge>
                                </TableCell>
                                <TableCell class="text-muted-foreground">{serviceName(port) ?? '—'}</TableCell>
                            </TableRow>
                        {/each}
                    </TableBody>
                </Table>
            </div>
        {/if}

        <div class="grid gap-3 sm:grid-cols-2">
            {@render listCard('Hostnames', report.hostnames)}
            {@render listCard('Software (CPE)', report.cpes)}
            {@render listCard('Known vulnerabilities', report.vulns, true)}
        </div>
    </div>
{/snippet}

<Seo title="Port Scanner" description="See which ports of a host are known to be open, from Shodan's Internet-wide scan data." />

<div class="space-y-6">
    <div class="space-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">Port Scanner</h1>
        <p class="text-sm text-muted-foreground">Look up the open ports, hostnames, CPEs and known vulnerabilities Shodan has recorded for a host.</p>
    </div>

    <form onsubmit={submit}>
        <Card>
            <CardContent class="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <div class="grid gap-2">
                    <Label for="host">Host or IPv4</Label>
                    <Input id="host" bind:value={host} placeholder="example.com" required />
                </div>
                <Button type="submit" disabled={loading}>
                    {loading ? 'Looking up...' : 'Scan'}
                </Button>
            </CardContent>
        </Card>
    </form>

    <Alert>
        <InfoIcon />
        <AlertTitle>Passive lookup via Shodan InternetDB</AlertTitle>
        <AlertDescription>
            Nothing is sent to the target from your browser or from this site. Results come from <a
                href="https://internetdb.shodan.io"
                target="_blank"
                rel="noopener noreferrer"
                class="underline underline-offset-4"
            >
                Shodan InternetDB
            </a>, which reports what Shodan's own scanners last observed (updated roughly weekly). Hostnames are resolved to IPv4 over DNS-over-HTTPS
            first.
        </AlertDescription>
    </Alert>

    {#if failure}
        <Alert variant="destructive">
            <WarningOctagonIcon />
            <AlertTitle>Lookup failed</AlertTitle>
            <AlertDescription>{failure}</AlertDescription>
        </Alert>
    {/if}

    {#if scan.kind === 'none'}
        <p class="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            Shodan has no open ports on record for {scan.host} ({scan.ip}).
        </p>
    {/if}

    {#if scan.kind === 'found'}
        {@render reportView(scan.host, scan.report)}
    {/if}
</div>
