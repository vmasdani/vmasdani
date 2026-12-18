<script lang="ts">
    import PosReceipt from '#lib/components/pos-receipt.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { pos } from '#lib/portfolio/pos-store.svelte.ts';
</script>

<PosReceipt />

<Card>
    <CardContent class="overflow-x-auto">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Number</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead class="text-right">Items</TableHead>
                    <TableHead>Tender</TableHead>
                    <TableHead class="text-right">Total</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {#each pos.data.sales as sale (sale.id)}
                    <TableRow class="cursor-pointer" onclick={() => (pos.receipt = sale)}>
                        <TableCell class="font-mono text-xs text-primary">{sale.number}</TableCell>
                        <TableCell class="text-xs text-muted-foreground">
                            {new Date(sale.at).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}
                        </TableCell>
                        <TableCell class="text-right tabular-nums">{sale.totals.items}</TableCell>
                        <TableCell><Badge variant="outline">{sale.tender.toUpperCase()}</Badge></TableCell>
                        <TableCell class="text-right tabular-nums">{formatRupiah(sale.totals.total)}</TableCell>
                    </TableRow>
                {:else}
                    <TableRow>
                        <TableCell colspan={5} class="text-center text-muted-foreground">No sales yet. Ring some up on the Register.</TableCell>
                    </TableRow>
                {/each}
            </TableBody>
        </Table>
        <p class="mt-2 text-xs text-muted-foreground">Click a sale to show and print its receipt.</p>
    </CardContent>
</Card>
