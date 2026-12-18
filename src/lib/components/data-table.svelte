<script lang="ts" module>
    import type { RowData } from '@tanstack/table-core';

    declare module '@tanstack/table-core' {
        // Same type parameters as TanStack's own ColumnMeta, so the augmentation merges.
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        interface ColumnMeta<TData extends RowData, TValue> {
            /** Classes for the column's th and td (alignment, width). */
            class?: string;
            /** Name in the column menu and the CSV header when `header` is not a string. */
            label?: string;
            /** Footer value computed from the filtered rows. */
            total?: (rows: TData[]) => string;
            /** Value written to CSV; defaults to the accessor value. */
            csv?: (row: TData) => string | number | null;
        }
    }

    export interface Facet {
        /** Column id with `filterFn: facetFilter`. */
        column: string;
        title: string;
        /** Label for a raw value; defaults to the value itself. */
        label?: (value: string) => string;
        /** Option order; defaults to the order values first appear. */
        order?: string[];
        /** Options with counts, for columns whose cell holds several values (e.g. a list of roles). */
        options?: () => { value: string; count: number }[];
    }
</script>

<script lang="ts" generics="TData">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { createSvelteTable, FlexRender } from '#lib/components/ui/data-table/index.ts';
    import {
        DropdownMenu,
        DropdownMenuCheckboxItem,
        DropdownMenuContent,
        DropdownMenuItem,
        DropdownMenuLabel,
        DropdownMenuSeparator,
        DropdownMenuTrigger,
    } from '#lib/components/ui/dropdown-menu/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { downloadBlob } from '#lib/download.ts';
    import { PAGE_SIZES, pageRange, pageWindow, toCsv } from '#lib/portfolio/table.ts';
    import { cn } from '#lib/utils.ts';
    import {
        getCoreRowModel,
        getFacetedRowModel,
        getFacetedUniqueValues,
        getFilteredRowModel,
        getPaginationRowModel,
        getSortedRowModel,
        type ColumnDef,
        type ColumnFiltersState,
        type PaginationState,
        type SortingState,
        type Updater,
        type VisibilityState,
    } from '@tanstack/table-core';
    import {
        ArrowDownIcon,
        ArrowsDownUpIcon,
        ArrowUpIcon,
        CaretDoubleLeftIcon,
        CaretDoubleRightIcon,
        CaretLeftIcon,
        CaretRightIcon,
        DownloadSimpleIcon,
        FunnelSimpleIcon,
        MagnifyingGlassIcon,
        SlidersHorizontalIcon,
        XIcon,
    } from 'phosphor-svelte';
    import type { Snippet } from 'svelte';

    interface Props {
        data: TData[];
        // TanStack column defs mix value types per column.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        columns: ColumnDef<TData, any>[];
        getRowId?: (row: TData) => string;
        searchPlaceholder?: string;
        facets?: Facet[];
        initialSorting?: SortingState;
        /** Columns hidden until the user shows them. */
        initialHidden?: string[];
        /** Remembers page size and visible columns in localStorage under this key. */
        storageKey?: string;
        /** File name (without extension) for the CSV export; no export button without it. */
        exportName?: string;
        onrowclick?: (row: TData) => void;
        /** Highlights a row, e.g. the selected record. */
        activeId?: string;
        /** Extra controls at the end of the toolbar. */
        toolbar?: Snippet;
        empty?: string;
    }

    /**
     * shadcn-style data table on TanStack Table: global search ("/" focuses
     * it), faceted filters, sortable headers, column visibility, CSV export of
     * the filtered rows, footer totals, and pagination with 10/25/50/100 rows
     * per page plus numbered pages.
     */
    let {
        data,
        columns,
        getRowId,
        searchPlaceholder = 'Search…',
        facets = [],
        initialSorting = [],
        initialHidden = [],
        storageKey,
        exportName,
        onrowclick,
        activeId,
        toolbar,
        empty = 'No results.',
    }: Props = $props();

    interface Saved {
        pageSize: number;
        columnVisibility: VisibilityState;
    }

    function load(): Partial<Saved> {
        try {
            return storageKey ? JSON.parse(localStorage.getItem(`table:${storageKey}`) ?? '{}') : {};
        } catch {
            return {};
        }
    }

    // Read once at creation: the table is only created in the browser (demo bodies render after mount).
    const saved = load();
    // svelte-ignore state_referenced_locally
    let sorting = $state<SortingState>(initialSorting);
    let columnFilters = $state<ColumnFiltersState>([]);
    let globalFilter = $state('');
    // svelte-ignore state_referenced_locally
    let columnVisibility = $state<VisibilityState>(saved.columnVisibility ?? Object.fromEntries(initialHidden.map((id) => [id, false])));
    let pagination = $state<PaginationState>({ pageIndex: 0, pageSize: PAGE_SIZES.includes(saved.pageSize as never) ? saved.pageSize! : 10 });

    $effect(() => {
        if (storageKey) {
            const value: Saved = { pageSize: pagination.pageSize, columnVisibility };
            localStorage.setItem(`table:${storageKey}`, JSON.stringify(value));
        }
    });

    const apply = <T,>(updater: Updater<T>, current: T): T => (updater instanceof Function ? updater(current) : updater);

    const table = createSvelteTable({
        get data() {
            return data;
        },
        get columns() {
            return columns;
        },
        get getRowId() {
            return getRowId;
        },
        state: {
            get sorting() {
                return sorting;
            },
            get columnFilters() {
                return columnFilters;
            },
            get globalFilter() {
                return globalFilter;
            },
            get columnVisibility() {
                return columnVisibility;
            },
            get pagination() {
                return pagination;
            },
        },
        onSortingChange: (u) => (sorting = apply(u, sorting)),
        onColumnFiltersChange: (u) => {
            columnFilters = apply(u, columnFilters);
            pagination = { ...pagination, pageIndex: 0 };
        },
        onGlobalFilterChange: (u) => {
            globalFilter = apply(u, globalFilter);
            pagination = { ...pagination, pageIndex: 0 };
        },
        onColumnVisibilityChange: (u) => (columnVisibility = apply(u, columnVisibility)),
        onPaginationChange: (u) => (pagination = apply(u, pagination)),
        globalFilterFn: 'includesString',
        autoResetPageIndex: false,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFacetedRowModel: getFacetedRowModel(),
        getFacetedUniqueValues: getFacetedUniqueValues(),
    });

    const filteredRows = $derived(table.getFilteredRowModel().rows);
    const pageCount = $derived(table.getPageCount());
    // Keep the page in range when filters or data shrink the row count.
    $effect(() => {
        if (pagination.pageIndex > 0 && pagination.pageIndex >= pageCount) {
            pagination = { ...pagination, pageIndex: Math.max(0, pageCount - 1) };
        }
    });
    const range = $derived(pageRange(pagination.pageIndex, pagination.pageSize, filteredRows.length));
    const slots = $derived(pageWindow(pagination.pageIndex, pageCount));
    const filtered = $derived(globalFilter !== '' || columnFilters.length > 0);
    const hasTotals = $derived(columns.some((column) => column.meta?.total));
    const pageSizeItems = PAGE_SIZES.map((size) => ({ value: String(size), label: String(size) }));

    function facetValues(facet: Facet): { value: string; count: number }[] {
        if (facet.options) {
            return facet.options();
        }

        const counts = table.getColumn(facet.column)?.getFacetedUniqueValues() ?? new Map();
        const values = [...counts.keys()].map(String);
        const ordered = facet.order ? [...facet.order.filter((v) => values.includes(v)), ...values.filter((v) => !facet.order!.includes(v))] : values;

        return ordered.map((value) => ({ value, count: counts.get(value) ?? counts.get(Number(value)) ?? 0 }));
    }

    function facetSelected(column: string): string[] {
        return (table.getColumn(column)?.getFilterValue() as string[] | undefined) ?? [];
    }

    function toggleFacet(column: string, value: string, on: boolean) {
        const current = facetSelected(column);
        const next = on ? [...current, value] : current.filter((v) => v !== value);
        table.getColumn(column)?.setFilterValue(next.length > 0 ? next : undefined);
    }

    function columnLabel(id: string): string {
        const def = table.getColumn(id)?.columnDef;

        return def?.meta?.label ?? (typeof def?.header === 'string' ? def.header : id);
    }

    function exportCsv() {
        const visible = table.getVisibleLeafColumns().filter((column) => column.accessorFn || column.columnDef.meta?.csv);
        const rows = filteredRows.map((row) =>
            visible.map((column) => column.columnDef.meta?.csv?.(row.original) ?? (row.getValue(column.id) as string | number | null)),
        );
        downloadBlob(
            `${exportName}.csv`,
            new Blob(
                [
                    `\uFEFF${toCsv(
                        visible.map((column) => columnLabel(column.id)),
                        rows,
                    )}`,
                ],
                { type: 'text/csv;charset=utf-8' },
            ),
        );
    }

    let search = $state<HTMLInputElement | null>(null);

    function onkeydown(event: KeyboardEvent) {
        const target = event.target as HTMLElement;

        if (event.key === '/' && !event.metaKey && !event.ctrlKey && !target.closest('input, textarea, select, [contenteditable="true"]')) {
            event.preventDefault();
            search?.focus();
        }
    }
</script>

<svelte:window {onkeydown} />

<div data-slot="data-table" class="min-w-0 space-y-3">
    <div class="flex flex-wrap items-center gap-2">
        <div class="relative w-full sm:w-72">
            <MagnifyingGlassIcon class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                bind:ref={search}
                bind:value={() => globalFilter, (v) => table.setGlobalFilter(v)}
                placeholder={searchPlaceholder}
                class="pr-8 pl-8"
                aria-label="Search table"
            />
            <kbd
                class="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border px-1 font-mono text-[10px] text-muted-foreground sm:block"
            >
                /
            </kbd>
        </div>

        {#each facets as facet (facet.column)}
            {@const selected = facetSelected(facet.column)}
            <DropdownMenu>
                <DropdownMenuTrigger>
                    {#snippet child({ props })}
                        <Button {...props} variant="outline" size="sm" class="border-dashed">
                            <FunnelSimpleIcon />
                            {facet.title}
                            {#if selected.length > 0}
                                <span class="ml-1 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                                    {selected.length}
                                </span>
                            {/if}
                        </Button>
                    {/snippet}
                </DropdownMenuTrigger>
                <DropdownMenuContent class="max-h-80 w-56 p-1">
                    <DropdownMenuLabel>{facet.title}</DropdownMenuLabel>
                    {#each facetValues(facet) as option (option.value)}
                        <DropdownMenuCheckboxItem
                            checked={selected.includes(option.value)}
                            onCheckedChange={(on) => toggleFacet(facet.column, option.value, on)}
                            closeOnSelect={false}
                        >
                            <span class="flex-1 truncate">{facet.label?.(option.value) ?? option.value}</span>
                            <span class="font-mono text-[10px] text-muted-foreground">{option.count}</span>
                        </DropdownMenuCheckboxItem>
                    {/each}
                    {#if selected.length > 0}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => table.getColumn(facet.column)?.setFilterValue(undefined)} class="justify-center">
                            Clear filter
                        </DropdownMenuItem>
                    {/if}
                </DropdownMenuContent>
            </DropdownMenu>
        {/each}

        {#if filtered}
            <Button
                variant="ghost"
                size="sm"
                onclick={() => {
                    table.resetColumnFilters();
                    table.setGlobalFilter('');
                }}
            >
                Reset <XIcon />
            </Button>
        {/if}

        <div class="ml-auto flex items-center gap-2">
            {@render toolbar?.()}
            {#if exportName}
                <Button variant="outline" size="sm" onclick={exportCsv} title="Export the filtered rows as CSV"><DownloadSimpleIcon /> CSV</Button>
            {/if}
            <DropdownMenu>
                <DropdownMenuTrigger>
                    {#snippet child({ props })}
                        <Button {...props} variant="outline" size="sm"><SlidersHorizontalIcon /> Columns</Button>
                    {/snippet}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="max-h-96 w-52 p-1">
                    <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
                    {#each table.getAllLeafColumns().filter((column) => column.getCanHide()) as column (column.id)}
                        <DropdownMenuCheckboxItem
                            checked={column.getIsVisible()}
                            onCheckedChange={(on) => column.toggleVisibility(on)}
                            closeOnSelect={false}
                        >
                            {columnLabel(column.id)}
                        </DropdownMenuCheckboxItem>
                    {/each}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    </div>

    <div class="overflow-hidden rounded-xl border">
        <Table>
            <TableHeader class="bg-muted/40">
                {#each table.getHeaderGroups() as group (group.id)}
                    <TableRow class="hover:bg-transparent">
                        {#each group.headers as header (header.id)}
                            {@const sorted = header.column.getIsSorted()}
                            <TableHead class={cn('whitespace-nowrap', header.column.columnDef.meta?.class)}>
                                {#if header.isPlaceholder}
                                    <!-- empty -->
                                {:else if header.column.getCanSort() && typeof header.column.columnDef.header === 'string'}
                                    <button
                                        type="button"
                                        class={cn(
                                            '-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-muted hover:text-foreground',
                                            sorted && 'text-foreground',
                                        )}
                                        onclick={header.column.getToggleSortingHandler()}
                                        aria-label="Sort by {header.column.columnDef.header}"
                                    >
                                        {header.column.columnDef.header}
                                        {#if sorted === 'asc'}<ArrowUpIcon class="size-3" />{:else if sorted === 'desc'}<ArrowDownIcon
                                                class="size-3"
                                            />{:else}<ArrowsDownUpIcon class="size-3 opacity-40" />{/if}
                                    </button>
                                {:else}
                                    <FlexRender content={header.column.columnDef.header} context={header.getContext()} />
                                {/if}
                            </TableHead>
                        {/each}
                    </TableRow>
                {/each}
            </TableHeader>
            <TableBody>
                {#each table.getRowModel().rows as row (row.id)}
                    <TableRow
                        data-state={row.id === activeId ? 'selected' : undefined}
                        class={cn(onrowclick && 'cursor-pointer', row.id === activeId && 'bg-primary/10')}
                        tabindex={onrowclick ? 0 : undefined}
                        onclick={(event: MouseEvent) => {
                            if (!(event.target as HTMLElement).closest('button, a, input, [role="menuitem"]')) {
                                onrowclick?.(row.original);
                            }
                        }}
                        onkeydown={(event: KeyboardEvent) => {
                            if (event.key === 'Enter' && event.target === event.currentTarget) {
                                onrowclick?.(row.original);
                            }
                        }}
                    >
                        {#each row.getVisibleCells() as cell (cell.id)}
                            <TableCell class={cell.column.columnDef.meta?.class}>
                                <FlexRender content={cell.column.columnDef.cell} context={cell.getContext()} />
                            </TableCell>
                        {/each}
                    </TableRow>
                {:else}
                    <TableRow>
                        <TableCell colspan={table.getVisibleLeafColumns().length} class="h-24 text-center text-muted-foreground">{empty}</TableCell>
                    </TableRow>
                {/each}
            </TableBody>
            {#if hasTotals && filteredRows.length > 0}
                <TableFooter>
                    <TableRow class="hover:bg-transparent">
                        {#each table.getVisibleLeafColumns() as column, index (column.id)}
                            <TableCell class={cn('font-semibold whitespace-nowrap', column.columnDef.meta?.total && column.columnDef.meta.class)}>
                                {#if column.columnDef.meta?.total}
                                    {column.columnDef.meta.total(filteredRows.map((row) => row.original))}
                                {:else if index === 0}
                                    Total ({filteredRows.length})
                                {/if}
                            </TableCell>
                        {/each}
                    </TableRow>
                </TableFooter>
            {/if}
        </Table>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p class="text-muted-foreground">
            {range.from}–{range.to} of {filteredRows.length}
            {#if filtered}<span>(filtered from {data.length})</span>{/if}
        </p>
        <div class="flex flex-wrap items-center gap-4">
            <div class="flex items-center gap-2">
                <span class="text-muted-foreground">Rows per page</span>
                <Select
                    value={String(pagination.pageSize)}
                    items={pageSizeItems}
                    onValueChange={(v) => table.setPageSize(Number(v))}
                    size="sm"
                    class="w-20"
                    aria-label="Rows per page"
                />
            </div>
            <nav class="flex items-center gap-1" aria-label="Pagination">
                <Button
                    variant="outline"
                    size="icon-sm"
                    onclick={() => table.firstPage()}
                    disabled={!table.getCanPreviousPage()}
                    aria-label="First page"
                >
                    <CaretDoubleLeftIcon />
                </Button>
                <Button
                    variant="outline"
                    size="icon-sm"
                    onclick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    aria-label="Previous page"
                >
                    <CaretLeftIcon />
                </Button>
                {#each slots as slot, i (slot === 'gap' ? `gap-${i}` : slot)}
                    {#if slot === 'gap'}
                        <span class="px-1 text-muted-foreground">…</span>
                    {:else}
                        <Button
                            variant={slot === pagination.pageIndex ? 'default' : 'ghost'}
                            size="icon-sm"
                            class="tabular-nums"
                            onclick={() => table.setPageIndex(slot)}
                            aria-label="Page {slot + 1}"
                            aria-current={slot === pagination.pageIndex ? 'page' : undefined}
                        >
                            {slot + 1}
                        </Button>
                    {/if}
                {/each}
                <Button variant="outline" size="icon-sm" onclick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
                    <CaretRightIcon />
                </Button>
                <Button variant="outline" size="icon-sm" onclick={() => table.lastPage()} disabled={!table.getCanNextPage()} aria-label="Last page">
                    <CaretDoubleRightIcon />
                </Button>
            </nav>
        </div>
    </div>
</div>
