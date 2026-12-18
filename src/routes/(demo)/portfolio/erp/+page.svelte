<script lang="ts">
    import StatCard from '#lib/components/stat-card.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { belowReorder, inventoryValue, poTotal, stockLevels } from '#lib/portfolio/erp.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { ArrowRightIcon } from 'phosphor-svelte';

    const levels = $derived(stockLevels(erp.data.moves));
    const low = $derived(belowReorder(erp.data.items, levels));
    const pending = $derived(erp.data.orders.filter((po) => po.status === 'submitted'));
    const openValue = $derived(
        erp.data.orders.filter((po) => po.status === 'approved' || po.status === 'submitted').reduce((n, po) => n + poTotal(po), 0),
    );
</script>

<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <StatCard label="Inventory value" value={formatRupiah(inventoryValue(erp.data.items, levels))} tone="primary" />
    <StatCard label="Items at reorder point" value={String(low.length)} tone={low.length > 0 ? 'bad' : 'good'} />
    <StatCard label="POs awaiting approval" value={String(pending.length)} />
    <StatCard label="Open PO value" value={formatRupiah(openValue)} />
</div>

<div class="grid gap-4 lg:grid-cols-2">
    <Card>
        <CardHeader>
            <CardTitle>Reorder alerts</CardTitle>
            <CardDescription>On hand at or below the reorder point.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-2">
            {#each low as item (item.sku)}
                <div class="flex items-center justify-between gap-2">
                    <span>{item.name}</span>
                    <Badge variant="destructive">{levels[item.sku] ?? 0} / {item.reorderPoint} {item.unit}</Badge>
                </div>
            {:else}
                <p class="text-muted-foreground">All stock above reorder points.</p>
            {/each}
            <Button href="/portfolio/erp/purchasing" variant="outline" size="sm" class="mt-2">Create a purchase order <ArrowRightIcon /></Button>
        </CardContent>
    </Card>

    <Card>
        <CardHeader>
            <CardTitle>Approval chain</CardTitle>
            <CardDescription>Bigger purchase orders climb further.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-2">
            <p>Up to {formatRupiah(5_000_000)}: <strong>Supervisor</strong></p>
            <p>Up to {formatRupiah(25_000_000)}: <strong>Supervisor → Finance</strong></p>
            <p>Above: <strong>Supervisor → Finance → Director</strong></p>
            <p class="text-xs text-muted-foreground">You play every role in this demo.</p>
            {#if pending.length > 0}
                <Button href="/portfolio/erp/purchasing" size="sm" class="mt-2">Review {pending.length} pending <ArrowRightIcon /></Button>
            {/if}
        </CardContent>
    </Card>
</div>
