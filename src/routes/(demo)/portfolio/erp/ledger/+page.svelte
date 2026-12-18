<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';

    const itemName = (sku: string) => erp.data.items.find((item) => item.sku === sku)?.name ?? sku;
</script>

<Card>
    <CardContent class="overflow-x-auto">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Move</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead class="text-right">Qty</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {#each erp.data.moves.slice(0, 100) as move (move.id)}
                    <TableRow>
                        <TableCell class="font-mono text-xs">{move.id}</TableCell>
                        <TableCell class="text-xs text-muted-foreground">{move.at.slice(0, 16).replace('T', ' ')}</TableCell>
                        <TableCell>{itemName(move.sku)}</TableCell>
                        <TableCell><Badge variant="outline">{move.reason}</Badge></TableCell>
                        <TableCell class="font-mono text-xs">{move.ref}</TableCell>
                        <TableCell class="text-right tabular-nums {move.qty < 0 ? 'text-destructive' : 'text-primary'}">
                            {move.qty > 0 ? '+' : ''}{move.qty}
                        </TableCell>
                    </TableRow>
                {/each}
            </TableBody>
        </Table>
    </CardContent>
</Card>
