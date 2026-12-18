<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { countryName, fetchIpDetails, fetchTrace, type IpDetails, type TraceInfo } from '#lib/ip-info.ts';
    import { WarningOctagonIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    let loading = $state(true);
    let trace = $state<TraceInfo | null>(null);
    let details = $state<IpDetails | null>(null);
    let failure = $state<string | null>(null);

    async function load() {
        loading = true;
        failure = null;
        details = null;

        const found = await fetchTrace(window.location.hostname);
        trace = found;

        if (!found) {
            failure = 'Could not detect your IP address. Please try again.';
            loading = false;

            return;
        }

        // Enrichment is best-effort: the IP and country above already stand on their own.
        details = await fetchIpDetails(found.ip);
        loading = false;
    }

    onMount(() => {
        load();
    });

    const countryCode = $derived(details?.countryCode ?? trace?.countryCode ?? null);
    const country = $derived(details?.country ?? countryName(countryCode));
</script>

{#snippet fact(label: string, value?: string | null)}
    <Card>
        <CardContent>
            <div class="text-xs text-muted-foreground">{label}</div>
            <div class="mt-1 font-medium">{value && value !== '' ? value : '—'}</div>
        </CardContent>
    </Card>
{/snippet}

<Seo title="Check My IP" description="See your public IP address, country, city and ISP." />

<div class="space-y-6">
    <div class="flex items-end justify-between gap-4">
        <div class="space-y-1">
            <h1 class="text-2xl font-semibold tracking-tight">Check My IP &amp; Country</h1>
            <p class="text-sm text-muted-foreground">
                Your public address as Cloudflare sees it, with city and ISP from ipwho.is. Nothing is logged by this site.
            </p>
        </div>
        <Button variant="outline" onclick={load} disabled={loading}>
            {loading ? 'Checking...' : 'Refresh'}
        </Button>
    </div>

    {#if failure}
        <Alert variant="destructive">
            <WarningOctagonIcon />
            <AlertTitle>Request failed</AlertTitle>
            <AlertDescription>{failure}</AlertDescription>
        </Alert>
    {/if}

    {#if trace}
        <div class="rounded-lg border p-6 text-center">
            <div class="text-xs tracking-wide text-muted-foreground uppercase">Your IP address</div>
            <div class="mt-2 text-3xl font-semibold break-all tabular-nums">{trace.ip}</div>
            {#if country}
                <div class="mt-2 text-sm text-muted-foreground">
                    {details?.flag ? `${details.flag} ` : ''}{details?.city ? `${details.city}, ` : ''}{details?.region
                        ? `${details.region}, `
                        : ''}{country}
                    {countryCode ? `(${countryCode})` : ''}
                </div>
            {/if}
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
            {@render fact('Country', country)}
            {@render fact('Region', details?.region)}
            {@render fact('City', details?.city)}
            {@render fact('ISP', details?.isp ? `${details.isp}${details.asn ? ` (AS${details.asn})` : ''}` : null)}
            {@render fact('Cloudflare data center', trace.colo)}
        </div>

        {#if !loading && !details}
            <p class="text-sm text-muted-foreground">City and ISP details are unavailable right now (ipwho.is did not answer).</p>
        {/if}
    {/if}
</div>
