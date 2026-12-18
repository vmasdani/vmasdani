<script lang="ts">
    import DataTable from '#lib/components/data-table.svelte';
    import PosReceipt from '#lib/components/pos-receipt.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { renderSnippet } from '#lib/components/ui/data-table/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import type { Sale, Tender } from '#lib/portfolio/pos.ts';
    import { pos } from '#lib/portfolio/pos-store.svelte.ts';
    import { facetFilter } from '#lib/portfolio/table.ts';
    import type { ColumnDef } from '@tanstack/table-core';

    const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const sum = (rows: Sale[], value: (s: Sale) => number) => formatRupiah(rows.reduce((n, s) => n + value(s), 0));

    const columns: ColumnDef<Sale>[] = [
        { id: 'number', accessorFn: (s) => s.number, header: 'Number', enableHiding: false, meta: { class: 'font-mono text-xs text-primary' } },
        {
            id: 'time',
            accessorFn: (s) => s.at,
            header: 'Time',
            cell: ({ getValue }) => new Date(getValue<string>()).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }),
            meta: { class: 'text-xs text-muted-foreground whitespace-nowrap' },
        },
        {
            id: 'day',
            accessorFn: (s) => day(s.at),
            header: 'Day',
            filterFn: facetFilter,
            enableSorting: false,
            meta: { class: 'text-xs whitespace-nowrap' },
        },
        {
            id: 'lines',
            accessorFn: (s) => s.lines.map((l) => `${l.qty}× ${l.name}`).join(', '),
            header: 'Items',
            enableSorting: false,
            meta: { class: 'max-w-72 truncate text-xs text-muted-foreground' },
        },
        {
            id: 'qty',
            accessorFn: (s) => s.totals.items,
            header: 'Qty',
            meta: { class: 'text-right tabular-nums', total: (rows) => String(rows.reduce((n, s) => n + s.totals.items, 0)) },
        },
        {
            id: 'tender',
            accessorFn: (s) => s.tender,
            header: 'Tender',
            filterFn: facetFilter,
            cell: ({ getValue }) => renderSnippet(tenderCell, getValue<Tender>()),
        },
        {
            id: 'discount',
            accessorFn: (s) => s.totals.discount,
            header: 'Discount',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: 'text-right tabular-nums whitespace-nowrap', total: (rows) => sum(rows, (s) => s.totals.discount) },
        },
        {
            id: 'tax',
            accessorFn: (s) => s.totals.tax,
            header: 'PPN',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: 'text-right tabular-nums whitespace-nowrap', total: (rows) => sum(rows, (s) => s.totals.tax) },
        },
        {
            id: 'total',
            accessorFn: (s) => s.totals.total,
            header: 'Total',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: 'text-right tabular-nums whitespace-nowrap', total: (rows) => sum(rows, (s) => s.totals.total) },
        },
    ];
    // Newest day first in the Day filter.
    const days = $derived([...new Set(pos.data.sales.map((s) => day(s.at)))]);
</script>

{#snippet tenderCell(tender: Tender)}
    <Badge variant="outline">{tender.toUpperCase()}</Badge>
{/snippet}

<PosReceipt />

<Card>
    <CardHeader>
        <CardTitle>Sales</CardTitle>
        <CardDescription>Click a sale to show and print its receipt. Totals cover the filtered rows.</CardDescription>
    </CardHeader>
    <CardContent>
        <DataTable
            data={pos.data.sales}
            {columns}
            facets={[
                { column: 'tender', title: 'Tender', label: (v) => v.toUpperCase() },
                { column: 'day', title: 'Day', order: days },
            ]}
            getRowId={(s) => s.id}
            initialSorting={[{ id: 'time', desc: true }]}
            initialHidden={['discount', 'tax']}
            storageKey="pos-sales"
            exportName="sales"
            searchPlaceholder="Search number or item…"
            empty="No sales yet. Ring some up on the Register."
            onrowclick={(sale) => (pos.receipt = sale)}
        />
    </CardContent>
</Card>
