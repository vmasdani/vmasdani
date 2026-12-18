<script lang="ts">
    import DataTable from '#lib/components/data-table.svelte';
    import ProjectSheet from '#lib/components/project-sheet.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { renderSnippet } from '#lib/components/ui/data-table/index.ts';
    import {
        DropdownMenu,
        DropdownMenuContent,
        DropdownMenuItem,
        DropdownMenuSeparator,
        DropdownMenuTrigger,
    } from '#lib/components/ui/dropdown-menu/index.ts';
    import {
        contractBreakdown,
        dueLabel,
        dueStatus,
        durationDays,
        paymentStatus,
        STAGE_LABELS,
        TENDER_LABELS,
        WORK_TYPES,
        type Project,
        type Stage,
        type TenderStatus,
    } from '#lib/portfolio/construction.ts';
    import { construction, todayIso } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { facetFilter } from '#lib/portfolio/table.ts';
    import { cn } from '#lib/utils.ts';
    import { goto } from '$app/navigation';
    import type { ColumnDef } from '@tanstack/table-core';
    import { CalculatorIcon, DotsThreeIcon, EyeIcon, PrinterIcon, ReceiptIcon, SignInIcon } from 'phosphor-svelte';
    import { tick } from 'svelte';

    const today = todayIso();
    let sheetOpen = $state(false);
    const projects = $derived(construction.data.projects);

    function open(project: Project) {
        construction.select(project.id);
        sheetOpen = true;
    }

    function go(project: Project, section: string) {
        construction.select(project.id);
        goto(`/portfolio/construction/${section}`);
    }

    async function print(project: Project) {
        open(project);
        await tick();
        // Let the sheet finish opening before the print dialog freezes the page.
        setTimeout(() => window.print(), 250);
    }

    const sum = (rows: Project[], value: (p: Project) => number) => formatRupiah(rows.reduce((n, p) => n + value(p), 0));
    const net = (p: Project) => {
        const b = contractBreakdown(p);

        return b.base - b.pph;
    };
    const budget = (p: Project) => contractBreakdown(p).projectedCost;
    const realized = (p: Project) => contractBreakdown(p).realizedCost;
    const money = 'text-right tabular-nums whitespace-nowrap';
    const date = 'tabular-nums whitespace-nowrap';
    const STAGE_ORDER = Object.keys(STAGE_LABELS);

    const columns: ColumnDef<Project>[] = [
        {
            id: 'actions',
            header: '',
            enableHiding: false,
            enableSorting: false,
            cell: ({ row }) => renderSnippet(actions, row.original),
            meta: { class: 'w-10' },
        },
        {
            id: 'name',
            accessorFn: (p) => p.name,
            header: 'Project',
            cell: ({ row }) => renderSnippet(nameCell, row.original),
            enableHiding: false,
            meta: { class: 'min-w-64' },
        },
        { id: 'cooperation', accessorFn: (p) => (p.cooperation === 'joint' ? 'Joint' : 'Own'), header: 'Type', filterFn: facetFilter },
        { id: 'year', accessorFn: (p) => String(p.year), header: 'Year', filterFn: facetFilter, meta: { class: 'tabular-nums' } },
        { id: 'client', accessorFn: (p) => p.client, header: 'Client', meta: { class: 'min-w-48' } },
        { id: 'marketing', accessorFn: (p) => p.marketing ?? '—', header: 'Marketing', filterFn: facetFilter },
        { id: 'region', accessorFn: (p) => p.region, header: 'Region', filterFn: facetFilter, meta: { class: 'whitespace-nowrap' } },
        { id: 'workType', accessorFn: (p) => p.workType ?? '—', header: 'Work type', filterFn: facetFilter, meta: { class: 'whitespace-nowrap' } },
        {
            id: 'contract',
            accessorFn: (p) => p.contractValue,
            header: 'Contract',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: money, total: (rows) => sum(rows, (p) => p.contractValue) },
        },
        {
            id: 'net',
            accessorFn: net,
            header: 'Net after tax',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: money, total: (rows) => sum(rows, net) },
        },
        {
            id: 'budget',
            accessorFn: budget,
            header: 'Budget (RAB)',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: money, total: (rows) => sum(rows, budget) },
        },
        {
            id: 'realized',
            accessorFn: realized,
            header: 'Realized',
            cell: ({ getValue }) => formatRupiah(getValue<number>()),
            meta: { class: money, total: (rows) => sum(rows, realized) },
        },
        {
            id: 'variance',
            accessorFn: (p) => budget(p) - realized(p),
            header: 'Variance',
            cell: ({ getValue }) => renderSnippet(varianceCell, getValue<number>()),
            meta: { class: money, total: (rows) => sum(rows, (p) => budget(p) - realized(p)), csv: (p) => budget(p) - realized(p) },
        },
        {
            id: 'payment',
            accessorFn: (p) => paymentStatus(p) ?? 'none',
            header: 'Payment',
            filterFn: facetFilter,
            cell: ({ getValue }) => renderSnippet(paymentCell, getValue<string>()),
        },
        {
            id: 'stage',
            accessorFn: (p) => String(p.stage),
            header: 'Stage',
            filterFn: facetFilter,
            cell: ({ row }) => renderSnippet(stageCell, row.original.stage),
            meta: { csv: (p) => `${p.stage} (${STAGE_LABELS[p.stage]})` },
        },
        {
            id: 'tender',
            accessorFn: (p) => p.tender,
            header: 'Tender',
            filterFn: facetFilter,
            cell: ({ getValue }) => renderSnippet(tenderCell, getValue<TenderStatus>()),
        },
        { id: 'start', accessorFn: (p) => p.startDate, header: 'Start', meta: { class: date } },
        { id: 'end', accessorFn: (p) => p.deadline, header: 'Planned end', meta: { class: date } },
        {
            id: 'spk',
            accessorFn: (p) => p.spkDate ?? '',
            header: 'SPK date',
            cell: ({ getValue }) => getValue<string>() || '—',
            meta: { class: date },
        },
        { id: 'duration', accessorFn: (p) => durationDays(p), header: 'Days', meta: { class: 'text-right tabular-nums' } },
        {
            id: 'due',
            // Sort late work first: late days count negative.
            accessorFn: (p) => {
                const due = dueStatus(p, today);

                return due.kind === 'done' ? 100_000 : due.kind === 'late' ? -due.days : due.days;
            },
            header: 'Due',
            cell: ({ row }) => renderSnippet(dueCell, row.original),
            meta: { csv: (p) => dueLabel(dueStatus(p, today)) },
        },
    ];

    const facets = [
        { column: 'tender', title: 'Tender', label: (v: string) => TENDER_LABELS[v as TenderStatus], order: ['prospect', 'bidding', 'won', 'lost'] },
        { column: 'stage', title: 'Stage', label: (v: string) => `${v} · ${STAGE_LABELS[Number(v) as Stage]}`, order: STAGE_ORDER },
        { column: 'workType', title: 'Work type', order: [...WORK_TYPES] },
        { column: 'payment', title: 'Payment', label: (v: string) => ({ paid: 'Paid', outstanding: 'Outstanding', none: 'No contract' })[v] ?? v },
        { column: 'year', title: 'Year', order: ['2027', '2026', '2025'] },
        { column: 'region', title: 'Region' },
    ];

    const stats = $derived({
        late: projects.filter((p) => dueStatus(p, today).kind === 'late').length,
        running: projects.filter((p) => p.stage === 4).length,
        unpaid: projects.filter((p) => paymentStatus(p) === 'outstanding').length,
    });
</script>

{#snippet actions(project: Project)}
    <DropdownMenu>
        <DropdownMenuTrigger>
            {#snippet child({ props })}
                <Button {...props} variant="ghost" size="icon-sm" aria-label="Actions for {project.name}"><DotsThreeIcon weight="bold" /></Button>
            {/snippet}
        </DropdownMenuTrigger>
        <DropdownMenuContent class="w-44 p-1">
            <DropdownMenuItem onSelect={() => open(project)}><EyeIcon /> Quick view</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => go(project, 'projects')}><SignInIcon /> Open project</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => go(project, 'budget')}><CalculatorIcon /> Budget</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => go(project, 'billing')}><ReceiptIcon /> Billing</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => print(project)}><PrinterIcon /> Print summary</DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
{/snippet}

{#snippet nameCell(project: Project)}
    <span class="block font-medium">{project.name}</span>
    <span class="font-mono text-[11px] text-muted-foreground">{project.id.toUpperCase()}</span>
{/snippet}

{#snippet varianceCell(value: number)}
    <span class={cn(value < 0 && 'text-destructive')}>{formatRupiah(value)}</span>
{/snippet}

{#snippet paymentCell(value: string)}
    {#if value === 'none'}<span class="text-muted-foreground">—</span>{:else}<Badge variant={value === 'paid' ? 'default' : 'secondary'}>
            {value === 'paid' ? 'Paid' : 'Outstanding'}
        </Badge>{/if}
{/snippet}

{#snippet stageCell(stage: Stage)}
    <span class="flex items-center gap-2 whitespace-nowrap">
        <span class="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
            {stage}
        </span>
        {STAGE_LABELS[stage]}
    </span>
{/snippet}

{#snippet tenderCell(tender: TenderStatus)}
    <Badge variant={tender === 'won' ? 'default' : tender === 'lost' ? 'destructive' : 'outline'}>{TENDER_LABELS[tender]}</Badge>
{/snippet}

{#snippet dueCell(project: Project)}
    {@const due = dueStatus(project, today)}
    <span
        class={cn(
            'whitespace-nowrap tabular-nums',
            due.kind === 'late' && 'font-medium text-destructive',
            due.kind === 'done' && 'text-muted-foreground',
        )}
    >
        {dueLabel(due)}
    </span>
{/snippet}

<div class="flex flex-wrap gap-2 text-sm">
    <Badge variant="outline">{projects.length} projects</Badge>
    <Badge variant="secondary">{stats.running} in execution</Badge>
    <Badge variant="destructive">{stats.late} past planned end</Badge>
    <Badge variant="outline">{stats.unpaid} with outstanding billing</Badge>
</div>

<DataTable
    data={projects}
    {columns}
    {facets}
    getRowId={(p) => p.id}
    searchPlaceholder="Search project, client, region…"
    initialSorting={[{ id: 'start', desc: true }]}
    initialHidden={['cooperation', 'marketing', 'net', 'spk', 'duration']}
    storageKey="construction-register"
    exportName="project-register"
    activeId={sheetOpen ? construction.data.selectedId : undefined}
    onrowclick={open}
/>

<ProjectSheet bind:open={sheetOpen} order={projects} />
