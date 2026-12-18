<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { rolledCost, stockLevels } from '#lib/portfolio/erp.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';

    const levels = $derived(stockLevels(erp.data.moves));
</script>

<Card>
    <CardContent class="overflow-x-auto">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Kind</TableHead>
                    <TableHead class="text-right">On hand</TableHead>
                    <TableHead class="text-right">Reorder at</TableHead>
                    <TableHead class="text-right">Unit cost</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {#each erp.data.items as item (item.sku)}
                    {@const onHand = levels[item.sku] ?? 0}
                    <TableRow>
                        <TableCell class="font-mono text-xs">{item.sku}</TableCell>
                        <TableCell>{item.name}</TableCell>
                        <TableCell><Badge variant="outline">{item.kind}</Badge></TableCell>
                        <TableCell class="text-right tabular-nums {onHand <= item.reorderPoint ? 'text-destructive' : ''}">
                            {onHand}
                            {item.unit}
                        </TableCell>
                        <TableCell class="text-right tabular-nums">{item.reorderPoint}</TableCell>
                        <TableCell class="text-right tabular-nums">
                            {formatRupiah(item.kind === 'raw' ? item.cost : rolledCost(erp.data.items, erp.data.boms, item.sku))}
                        </TableCell>
                    </TableRow>
                {/each}
            </TableBody>
        </Table>
        <p class="mt-2 text-xs text-muted-foreground">Sub-assembly and finished costs are rolled up from their bills of materials.</p>
    </CardContent>
</Card>
