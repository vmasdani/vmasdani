<script lang="ts">
    import DataTable from '#lib/components/data-table.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { renderSnippet } from '#lib/components/ui/data-table/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { demoMerchants, METHOD_LABELS, type Method, type Transaction, type TxStatus } from '#lib/portfolio/payments.ts';
    import { payments } from '#lib/portfolio/payments-store.svelte.ts';
    import { facetFilter } from '#lib/portfolio/table.ts';
    import type { ColumnDef } from '@tanstack/table-core';

    const merchantName = (id: string) => demoMerchants.find((m) => m.id === id)?.name ?? id;
    const statusVariant: Record<TxStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        paid: 'default',
        pending: 'secondary',
        expired: 'outline',
        failed: 'destructive',
        refunded: 'outline',
    };
    const total = (rows: Transaction[], value: (tx: Transaction) => number) => formatRupiah(rows.reduce((n, tx) => n + value(tx), 0));

    const columns: ColumnDef<Transaction>[] = [
        { id: 'ref', accessorFn: (tx) => tx.ref, header: 'Ref', enableHiding: false, meta: { class: 'font-mono text-xs whitespace-nowrap' } },
        {
            id: 'created',
            accessorFn: (tx) => tx.createdAt,
            header: 'Created',
            cell: ({ getValue }) => new Date(getValue<string>()).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }),
            meta: { class: 'text-xs text-muted-foreground whitespace-nowrap' },
        },
        {
            id: 'merchant',
            accessorFn: (tx) => merchantName(tx.merchantId),
            header: 'Merchant',
            filterFn: facetFilter,
            meta: { class: 'max-w-48 truncate' },
        },
        { id: 'method', accessorFn: (tx) => METHOD_LABELS[tx.method], header: 'Method', filterFn: facetFilter },
        {
            id: 'amount',
            accessorFn: (tx) => tx.amount,
            header: 'Amount',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: 'text-right tabular-nums whitespace-nowrap', total: (rows) => total(rows, (tx) => tx.amount) },
        },
        {
            id: 'fee',
            accessorFn: (tx) => tx.fee,
            header: 'Fee',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: 'text-right text-xs text-muted-foreground tabular-nums whitespace-nowrap', total: (rows) => total(rows, (tx) => tx.fee) },
        },
        {
            id: 'status',
            accessorFn: (tx) => tx.status,
            header: 'Status',
            filterFn: facetFilter,
            cell: ({ getValue }) => renderSnippet(statusCell, getValue<TxStatus>()),
        },
        {
            id: 'paidAt',
            accessorFn: (tx) => tx.paidAt ?? '',
            header: 'Paid at',
            cell: ({ getValue }) =>
                getValue<string>() ? new Date(getValue<string>()).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : '—',
            meta: { class: 'text-xs whitespace-nowrap' },
        },
        {
            id: 'actions',
            header: '',
            enableSorting: false,
            enableHiding: false,
            cell: ({ row }) => renderSnippet(actionCell, row.original),
            meta: { class: 'text-right' },
        },
    ];
</script>

{#snippet statusCell(status: TxStatus)}
    <Badge variant={statusVariant[status]}>{status}</Badge>
{/snippet}

{#snippet actionCell(tx: Transaction)}
    {#if tx.status === 'pending'}
        <Button size="xs" variant="outline" onclick={() => payments.apply(tx.id, 'pay')}>Mark paid</Button>
    {:else if tx.status === 'paid'}
        <Button size="xs" variant="ghost" onclick={() => payments.apply(tx.id, 'refund')}>Refund</Button>
    {/if}
{/snippet}

<Card>
    <CardContent>
        <DataTable
            data={payments.data.transactions}
            {columns}
            facets={[
                { column: 'status', title: 'Status', order: ['paid', 'pending', 'expired', 'failed', 'refunded'] },
                { column: 'method', title: 'Method', order: (Object.keys(METHOD_LABELS) as Method[]).map((m) => METHOD_LABELS[m]) },
                { column: 'merchant', title: 'Merchant' },
            ]}
            getRowId={(tx) => tx.id}
            initialSorting={[{ id: 'created', desc: true }]}
            initialHidden={['paidAt']}
            storageKey="payments-transactions"
            exportName="transactions"
            searchPlaceholder="Search ref, merchant, amount…"
            empty="No transactions match."
        />
    </CardContent>
</Card>

{#if payments.callbacks.length > 0}
    <Card>
        <CardHeader><CardTitle>Merchant callbacks (simulated)</CardTitle></CardHeader>
        <CardContent>
            <pre class="max-h-64 overflow-auto rounded-xl bg-muted/50 p-3 font-mono text-[11px]">{payments.callbacks.join('\n\n')}</pre>
        </CardContent>
    </Card>
{/if}
