<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { demoMerchants, settlementBatches } from '#lib/portfolio/payments.ts';
    import { payments } from '#lib/portfolio/payments-store.svelte.ts';

    const merchantName = (id: string) => demoMerchants.find((m) => m.id === id)?.name ?? id;
    const batches = $derived(settlementBatches(payments.data.transactions, payments.now));
</script>

<Card>
    <CardHeader>
        <CardTitle>Settlement batches</CardTitle>
        <CardDescription>Paid transactions settle to each merchant at D+1, net of fees.</CardDescription>
    </CardHeader>
    <CardContent class="overflow-x-auto">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Merchant</TableHead>
                    <TableHead class="text-right">Txns</TableHead>
                    <TableHead class="text-right">Gross</TableHead>
                    <TableHead class="text-right">Fees</TableHead>
                    <TableHead class="text-right">Net payout</TableHead>
                    <TableHead>Status</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {#each batches as batch (`${batch.merchantId}|${batch.date}`)}
                    <TableRow>
                        <TableCell class="font-mono text-xs">{batch.date}</TableCell>
                        <TableCell>{merchantName(batch.merchantId)}</TableCell>
                        <TableCell class="text-right tabular-nums">{batch.count}</TableCell>
                        <TableCell class="text-right tabular-nums">{formatRupiah(batch.gross)}</TableCell>
                        <TableCell class="text-right text-muted-foreground tabular-nums">-{formatRupiah(batch.fees)}</TableCell>
                        <TableCell class="text-right font-medium tabular-nums">{formatRupiah(batch.net)}</TableCell>
                        <TableCell><Badge variant={batch.status === 'settled' ? 'default' : 'secondary'}>{batch.status}</Badge></TableCell>
                    </TableRow>
                {/each}
            </TableBody>
        </Table>
    </CardContent>
</Card>
