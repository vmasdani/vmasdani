<script lang="ts">
    import StatCard from '#lib/components/stat-card.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { shiftSummary } from '#lib/portfolio/pos.ts';
    import { pos } from '#lib/portfolio/pos-store.svelte.ts';

    let openingCash = $state(200_000);
    let countedCash = $state(0);
    const current = $derived(pos.data.shift ? shiftSummary(pos.data.shift, pos.data.sales) : null);
    const closed = $derived(pos.data.closedShifts.map((shift) => ({ shift, summary: shiftSummary(shift, pos.data.sales) })));
    const time = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '');
</script>

{#if pos.data.shift && current}
    <Card>
        <CardHeader>
            <CardTitle>Current shift</CardTitle>
            <CardDescription>Opened {time(pos.data.shift.openedAt)} with {formatRupiah(pos.data.shift.openingCash)} in the drawer.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
            <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label="Transactions" value={String(current.count)} />
                <StatCard label="Gross" value={formatRupiah(current.gross)} tone="primary" />
                <StatCard label="Cash · QR" value={formatRupiah(current.cashSales)} hint="QR {formatRupiah(current.qrSales)}" />
                <StatCard label="Expected in drawer" value={formatRupiah(current.expectedCash)} />
            </div>
            <div class="flex flex-wrap items-end gap-2">
                <div class="grid gap-1">
                    <Label for="counted">Counted cash</Label>
                    <Input
                        id="counted"
                        type="number"
                        step={1000}
                        class="w-48"
                        bind:value={() => countedCash, (v) => (countedCash = Number(v) || 0)}
                    />
                </div>
                <Button variant="outline" onclick={() => (pos.closeShift(countedCash), (countedCash = 0))}>Close shift</Button>
            </div>
        </CardContent>
    </Card>
{:else}
    <Card class="max-w-lg">
        <CardHeader><CardTitle>No open shift</CardTitle></CardHeader>
        <CardContent class="flex flex-wrap items-end gap-3">
            <div class="grid gap-1">
                <Label for="opening">Opening cash in drawer</Label>
                <Input id="opening" type="number" step={10_000} class="w-48" bind:value={() => openingCash, (v) => (openingCash = Number(v) || 0)} />
            </div>
            <Button onclick={() => pos.openShift(openingCash)}>Open shift</Button>
        </CardContent>
    </Card>
{/if}

<Card>
    <CardHeader><CardTitle>Closed shifts</CardTitle></CardHeader>
    <CardContent class="space-y-2">
        {#each closed as { shift, summary } (shift.id)}
            <div class="grid gap-2 rounded-xl border p-3 sm:grid-cols-5">
                <div class="text-xs text-muted-foreground sm:col-span-2">{time(shift.openedAt)} – {time(shift.closedAt)}</div>
                <div class="tabular-nums">{summary.count} sales</div>
                <div class="tabular-nums">{formatRupiah(summary.gross)}</div>
                <div class="tabular-nums {summary.variance === 0 ? 'text-muted-foreground' : 'text-destructive'}">
                    Variance {formatRupiah(summary.variance ?? 0)}
                </div>
            </div>
        {:else}
            <p class="text-muted-foreground">No closed shifts yet.</p>
        {/each}
    </CardContent>
</Card>
