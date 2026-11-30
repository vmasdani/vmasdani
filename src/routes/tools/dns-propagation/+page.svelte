<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.ts';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import {
        DNS_RECORD_TYPES,
        DNS_RESOLVERS,
        answerKey,
        checkPropagation,
        summarize,
        type DnsRecordType,
        type PropagationOutcome,
        type ResolverResult,
    } from '#lib/dns-propagation.ts';
    import { CheckCircleIcon, WarningCircleIcon } from 'phosphor-svelte';

    const recordTypeItems = DNS_RECORD_TYPES.map((type) => ({ value: type, label: type }));

    let name = $state('example.com');
    let recordType = $state<DnsRecordType>('A');
    let loading = $state(false);
    let outcome = $state<PropagationOutcome | null>(null);
    let failure = $state<string | null>(null);

    async function submit(event: SubmitEvent) {
        event.preventDefault();
        const query = name.trim();

        if (query === '') {
            failure = 'Enter a domain to check.';

            return;
        }

        loading = true;
        failure = null;
        outcome = null;

        try {
            const results = await checkPropagation(query, recordType);

            outcome = summarize(results, recordType);
        } catch {
            failure = 'Could not run the check. Please try again.';
        } finally {
            loading = false;
        }
    }

    const consensusKey = $derived(outcome ? answerKey(recordType, outcome.consensus) : '');
</script>

{#snippet statusBadge(result: ResolverResult, matches: boolean)}
    {#if result.status === 'ok'}
        {#if matches}
            <Badge variant="outline" class="border-green-600/40 text-green-700 dark:text-green-500">Match</Badge>
        {:else}
            <Badge variant="destructive">Different</Badge>
        {/if}
    {:else if result.status === 'empty'}
        <Badge variant="outline">No records</Badge>
    {:else}
        <Badge variant="destructive">Error</Badge>
    {/if}
{/snippet}

<ToolPage slug="dns-propagation">
    <div class="space-y-4">
        <form onsubmit={submit}>
            <Card>
                <CardContent class="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                    <div class="grid gap-2">
                        <Label for="dns-name">Domain</Label>
                        <Input id="dns-name" bind:value={name} spellcheck={false} placeholder="example.com" class="font-mono" required />
                    </div>

                    <div class="grid gap-2">
                        <Label for="dns-type">Record type</Label>
                        <Select bind:value={recordType} items={recordTypeItems} id="dns-type" class="w-full sm:w-32" />
                    </div>

                    <Button type="submit" disabled={loading}>
                        {loading ? 'Checking...' : 'Check propagation'}
                    </Button>
                </CardContent>
            </Card>
        </form>

        {#if failure}
            <Alert variant="destructive">
                <WarningCircleIcon />
                <AlertTitle>Could not check</AlertTitle>
                <AlertDescription>{failure}</AlertDescription>
            </Alert>
        {/if}

        {#if loading}
            <Card>
                <CardContent class="space-y-3">
                    {#each DNS_RESOLVERS as resolver (resolver.id)}
                        <Skeleton class="h-12 w-full" />
                    {/each}
                </CardContent>
            </Card>
        {/if}

        {#if outcome && !loading}
            <div class="space-y-4">
                <Alert variant={outcome.propagated ? 'success' : 'default'}>
                    {#if outcome.propagated}
                        <CheckCircleIcon />
                    {:else}
                        <WarningCircleIcon />
                    {/if}
                    <AlertTitle>
                        {outcome.propagated ? 'Fully propagated' : outcome.answered === 0 ? 'No answers' : 'Not fully propagated'}
                    </AlertTitle>
                    <AlertDescription class="space-y-1">
                        <span class="block">
                            {outcome.propagated
                                ? `All ${outcome.answered} resolvers returned the same records.`
                                : outcome.answered === 0
                                  ? 'None of the resolvers returned records for this name.'
                                  : `${outcome.consensusCount} of ${outcome.answered} resolvers agree; ${outcome.distinct} distinct answer sets.`}
                        </span>
                        {#if outcome.consensus.length > 0}
                            <span class="block font-mono text-xs break-all">{outcome.consensus.join(', ')}</span>
                        {/if}
                    </AlertDescription>
                </Alert>

                <Card>
                    <CardContent class="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Resolver</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>{recordType} records</TableHead>
                                    <TableHead class="text-right">Time</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {#each outcome.results as result (result.id)}
                                    <TableRow>
                                        <TableCell class="align-top">
                                            <div class="font-medium">{result.name}</div>
                                            <div class="text-xs text-muted-foreground">{result.location}</div>
                                        </TableCell>
                                        <TableCell class="align-top">
                                            {@render statusBadge(
                                                result,
                                                result.status === 'ok' && answerKey(recordType, result.answers) === consensusKey,
                                            )}
                                        </TableCell>
                                        <TableCell class="align-top font-mono text-xs">
                                            {#if result.status === 'ok'}
                                                <ul class="space-y-0.5">
                                                    {#each result.answers as answer (answer)}
                                                        <li class="break-all">
                                                            {answer}
                                                        </li>
                                                    {/each}
                                                </ul>
                                            {:else}
                                                <span class="text-muted-foreground">{result.message}</span>
                                            {/if}
                                        </TableCell>
                                        <TableCell class="text-right align-top text-xs text-muted-foreground tabular-nums">
                                            {result.durationMs} ms
                                        </TableCell>
                                    </TableRow>
                                {/each}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        {/if}

        <p class="text-xs text-muted-foreground">
            Queries run in your browser against public DNS-over-HTTPS resolvers. Results reflect each resolver&apos;s cache, so a recent change can
            take up to the record&apos;s TTL to appear everywhere. Only resolvers that allow browser requests are included.
        </p>
    </div>
</ToolPage>
