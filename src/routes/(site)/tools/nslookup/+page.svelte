<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.ts';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import {
        dnsLookup,
        isIPv4,
        isIPv6,
        LOOKUP_RECORD_TYPES,
        lookupName,
        normalizeHost,
        type LookupRecordType,
        type LookupResult,
    } from '#lib/dns-lookup.ts';
    import { WarningOctagonIcon } from 'phosphor-svelte';

    const recordTypeItems = LOOKUP_RECORD_TYPES.map((type) => ({ value: type, label: type }));

    let host = $state('example.com');
    let recordType = $state<LookupRecordType>('A');
    let loading = $state(false);
    let result = $state<(LookupResult & { queried: string; type: LookupRecordType }) | null>(null);
    let failure = $state<string | null>(null);

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        const target = normalizeHost(host);

        if (!target) {
            failure = 'Enter a valid hostname or IP address.';

            return;
        }

        // An IP only makes sense as a reverse (PTR) lookup.
        const type: LookupRecordType = isIPv4(target) || isIPv6(target) ? 'PTR' : recordType;

        recordType = type;
        loading = true;
        failure = null;

        const lookup = await dnsLookup(target, type);

        result = { ...lookup, queried: lookupName(target, type), type };
        failure = lookup.status === 'error' ? lookup.message : null;
        loading = false;
    }
</script>

<Seo
    title="DNS Lookup"
    description="Resolve A, AAAA, MX, TXT, NS, CNAME, SOA, CAA and PTR records over DNS-over-HTTPS, straight from your browser."
/>

<div class="space-y-6">
    <div class="space-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">DNS Lookup</h1>
        <p class="text-sm text-muted-foreground">
            Query any record type through Cloudflare's DNS-over-HTTPS resolver (1.1.1.1). Enter an IP for a reverse (PTR) lookup.
        </p>
    </div>

    <form onsubmit={submit}>
        <Card>
            <CardContent class="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                <div class="grid gap-2">
                    <Label for="host">Hostname or IP</Label>
                    <Input id="host" bind:value={host} placeholder="example.com" required />
                </div>
                <div class="grid gap-2">
                    <Label for="type">Record type</Label>
                    <Select bind:value={recordType} items={recordTypeItems} id="type" class="w-full sm:w-28" />
                </div>
                <Button type="submit" disabled={loading}>
                    {loading ? 'Resolving...' : 'Lookup'}
                </Button>
            </CardContent>
        </Card>
    </form>

    {#if failure}
        <Alert variant="destructive">
            <WarningOctagonIcon />
            <AlertTitle>Lookup failed</AlertTitle>
            <AlertDescription>{failure}</AlertDescription>
        </Alert>
    {/if}

    {#if result && result.status !== 'error'}
        <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant={result.status === 'ok' ? 'default' : 'secondary'}>{result.rcode}</Badge>
                <span class="font-medium">{result.queried}</span>
                <span class="text-muted-foreground">{result.type}</span>
            </div>

            {#if result.records.length === 0}
                <p class="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">{result.message}</p>
            {:else}
                <div class="overflow-x-auto rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead class="text-right">TTL</TableHead>
                                <TableHead>Data</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {#each result.records as record, index (`${record.type}-${record.data}-${index}`)}
                                <TableRow>
                                    <TableCell class="font-medium">{record.name}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline">{record.type}</Badge>
                                    </TableCell>
                                    <TableCell class="text-right tabular-nums">{record.ttl ?? '—'}</TableCell>
                                    <TableCell class="font-mono text-xs break-all whitespace-normal">{record.data}</TableCell>
                                </TableRow>
                            {/each}
                        </TableBody>
                    </Table>
                </div>
            {/if}
        </div>
    {/if}
</div>
