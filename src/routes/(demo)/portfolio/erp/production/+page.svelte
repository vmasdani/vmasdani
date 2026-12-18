<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { explodeBom, produce, shortages, stockLevels } from '#lib/portfolio/erp.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';

    const levels = $derived(stockLevels(erp.data.moves));
    const itemName = (sku: string) => erp.data.items.find((item) => item.sku === sku)?.name ?? sku;
    const unit = (sku: string) => erp.data.items.find((item) => item.sku === sku)?.unit ?? '';
    const buildable = $derived(Object.keys(erp.data.boms).map((sku) => ({ value: sku, label: `${sku} · ${itemName(sku)}` })));
    let product = $state('FG-LVMDP');
    let qty = $state(1);
    const missing = $derived(shortages(erp.data, product, qty));
    const raw = $derived(qty > 0 ? Object.entries(explodeBom(erp.data.boms, product, qty)) : []);
</script>

<Card>
    <CardHeader>
        <CardTitle>Work order</CardTitle>
        <CardDescription>Consumes the direct components and adds the product to stock.</CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
        <div class="grid items-end gap-2 sm:grid-cols-[1fr_7rem_auto]">
            <div class="grid gap-1">
                <Label class="text-xs">Product</Label>
                <Select bind:value={product} items={buildable} class="w-full" aria-label="Product" />
            </div>
            <div class="grid gap-1">
                <Label class="text-xs">Quantity</Label>
                <Input type="number" min={1} bind:value={() => qty, (v) => (qty = Math.max(1, Math.floor(Number(v) || 1)))} />
            </div>
            <Button disabled={missing.length > 0} onclick={() => erp.run((s) => produce(s, product, qty, new Date().toISOString()))}>Produce</Button>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
            <div>
                <p class="mb-2 font-medium">Direct components</p>
                <ul class="space-y-1">
                    {#each erp.data.boms[product] ?? [] as line (line.sku)}
                        {@const need = line.qty * qty}
                        {@const have = levels[line.sku] ?? 0}
                        <li class="flex justify-between gap-2">
                            <span>{itemName(line.sku)}</span>
                            <span class="tabular-nums {have < need ? 'text-destructive' : 'text-muted-foreground'}">
                                {need} needed / {have} on hand
                            </span>
                        </li>
                    {/each}
                </ul>
            </div>
            <div>
                <p class="mb-2 font-medium">Exploded to raw materials</p>
                <ul class="space-y-1 text-muted-foreground">
                    {#each raw as [sku, n] (sku)}
                        <li class="flex justify-between gap-2"><span>{itemName(sku)}</span><span class="tabular-nums">{n} {unit(sku)}</span></li>
                    {/each}
                </ul>
            </div>
        </div>
        {#if missing.length > 0}
            <p class="text-xs text-destructive">
                Short: {missing.map((m) => `${itemName(m.sku)} (${m.short})`).join(', ')}. Build the sub-assemblies first or buy raw materials.
            </p>
        {/if}
    </CardContent>
</Card>

<Card>
    <CardHeader><CardTitle>Work orders</CardTitle></CardHeader>
    <CardContent class="space-y-1">
        {#each erp.data.workOrders as wo (wo.id)}
            <p class="flex justify-between gap-2">
                <span class="font-mono text-xs">{wo.id}</span><span>{wo.qty} × {itemName(wo.product)}</span><span
                    class="text-xs text-muted-foreground"
                >
                    {wo.at.slice(0, 16).replace('T', ' ')}
                </span>
            </p>
        {:else}
            <p class="text-muted-foreground">No work orders yet.</p>
        {/each}
    </CardContent>
</Card>
