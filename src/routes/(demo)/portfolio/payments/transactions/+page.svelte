<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { demoMerchants, filterTransactions, METHOD_LABELS, type Method, type TxStatus } from '#lib/portfolio/payments.ts';
    import { payments } from '#lib/portfolio/payments-store.svelte.ts';

    const PAGE = 15;
    let status = $state<TxStatus | 'all'>('all');
    let method = $state<Method | 'all'>('all');
    let merchantId = $state('all');
    let query = $state('');
    let page = $state(0);

    const merchantName = (id: string) => demoMerchants.find((m) => m.id === id)?.name ?? id;
    const merchantItems = [{ value: 'all', label: 'All merchants' }, ...demoMerchants.map((m) => ({ value: m.id, label: m.name }))];
    const statusItems: { value: TxStatus | 'all'; label: string }[] = [
        { value: 'all', label: 'All statuses' },
        { value: 'paid', label: 'Paid' },
        { value: 'pending', label: 'Pending' },
        { value: 'expired', label: 'Expired' },
        { value: 'failed', label: 'Failed' },
        { value: 'refunded', label: 'Refunded' },
    ];
    const methodItems: { value: Method | 'all'; label: string }[] = [
        { value: 'all', label: 'All methods' },
        ...(Object.keys(METHOD_LABELS) as Method[]).map((m) => ({ value: m, label: METHOD_LABELS[m] })),
    ];
    const statusVariant: Record<TxStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        paid: 'default',
        pending: 'secondary',
        expired: 'outline',
        failed: 'destructive',
        refunded: 'outline',
    };

    const filtered = $derived(filterTransactions(payments.data.transactions, { status, method, merchantId, query }));
    const pages = $derived(Math.max(1, Math.ceil(filtered.length / PAGE)));
    const shown = $derived(filtered.slice(page * PAGE, page * PAGE + PAGE));

    $effect(() => {
        void [status, method, merchantId, query];
        page = 0;
    });
</script>

<div class="flex flex-wrap gap-2">
    <Input bind:value={query} placeholder="Search ref or amount" class="w-48" aria-label="Search" />
    <Select bind:value={status} items={statusItems} class="w-36" aria-label="Status" />
    <Select bind:value={method} items={methodItems} class="w-40" aria-label="Method" />
    <Select bind:value={merchantId} items={merchantItems} class="w-52" aria-label="Merchant" />
</div>

<Card>
    <CardContent class="overflow-x-auto">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Ref</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Merchant</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead class="text-right">Amount</TableHead>
                    <TableHead class="text-right">Fee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {#each shown as tx (tx.id)}
                    <TableRow>
                        <TableCell class="font-mono text-xs">{tx.ref}</TableCell>
                        <TableCell class="text-xs text-muted-foreground">
                            {new Date(tx.createdAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}
                        </TableCell>
                        <TableCell class="max-w-40 truncate">{merchantName(tx.merchantId)}</TableCell>
                        <TableCell>{METHOD_LABELS[tx.method]}</TableCell>
                        <TableCell class="text-right tabular-nums">{formatRupiah(tx.amount)}</TableCell>
                        <TableCell class="text-right text-xs text-muted-foreground tabular-nums">{formatRupiah(tx.fee)}</TableCell>
                        <TableCell><Badge variant={statusVariant[tx.status]}>{tx.status}</Badge></TableCell>
                        <TableCell class="text-right">
                            {#if tx.status === 'pending'}
                                <Button size="xs" variant="outline" onclick={() => payments.apply(tx.id, 'pay')}>Mark paid</Button>
                            {:else if tx.status === 'paid'}
                                <Button size="xs" variant="ghost" onclick={() => payments.apply(tx.id, 'refund')}>Refund</Button>
                            {/if}
                        </TableCell>
                    </TableRow>
                {:else}
                    <TableRow><TableCell colspan={8} class="text-center text-muted-foreground">No transactions match.</TableCell></TableRow>
                {/each}
            </TableBody>
        </Table>
    </CardContent>
</Card>

<div class="flex items-center justify-between text-xs text-muted-foreground">
    <span>{filtered.length} transactions</span>
    <div class="flex items-center gap-2">
        <Button size="xs" variant="outline" disabled={page === 0} onclick={() => (page -= 1)}>Prev</Button>
        <span>Page {page + 1} / {pages}</span>
        <Button size="xs" variant="outline" disabled={page >= pages - 1} onclick={() => (page += 1)}>Next</Button>
    </div>
</div>

{#if payments.callbacks.length > 0}
    <Card>
        <CardHeader><CardTitle>Merchant callbacks (simulated)</CardTitle></CardHeader>
        <CardContent>
            <pre class="max-h-64 overflow-auto rounded-xl bg-muted/50 p-3 font-mono text-[11px]">{payments.callbacks.join('\n\n')}</pre>
        </CardContent>
    </Card>
{/if}
