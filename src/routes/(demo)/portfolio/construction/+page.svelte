<script lang="ts">
    import { goto } from '$app/navigation';
    import DataTable from '#lib/components/data-table.svelte';
    import DonutChart from '#lib/components/donut-chart.svelte';
    import StatCard from '#lib/components/stat-card.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { renderSnippet } from '#lib/components/ui/data-table/index.ts';
    import {
        cashPosition,
        contractBreakdown,
        dueStatus,
        recap,
        scheduleHealth,
        STAGE_LABELS,
        WORK_TYPES,
        type Project,
    } from '#lib/portfolio/construction.ts';
    import { construction, todayIso } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiahShort } from '#lib/portfolio/money.ts';
    import { facetFilter } from '#lib/portfolio/table.ts';
    import { cn } from '#lib/utils.ts';
    import type { ColumnDef } from '@tanstack/table-core';

    const today = todayIso();
    const summary = $derived(recap(construction.data.projects));
    const running = $derived(construction.data.projects.filter((p) => p.tender === 'won' && p.stage <= 4));
    const late = $derived(construction.data.projects.filter((p) => dueStatus(p, today).kind === 'late').length);
    const healthLabel = { 'on-track': 'On track', behind: 'Behind', late: 'Late', done: 'Done' };

    const byStage = $derived(
        [
            ['Prospect & tender', [0, 1, 2]],
            ['Contract signed', [3]],
            ['Execution', [4]],
            ['Completion & maintenance', [5, 6]],
            ['Closed', [7]],
        ].map(([label, stages]) => ({
            label: label as string,
            value: construction.data.projects.filter((p) => (stages as number[]).includes(p.stage)).length,
        })),
    );
    const byType = $derived(
        WORK_TYPES.map((type) => ({
            label: type,
            value: construction.data.projects.filter((p) => p.tender === 'won' && p.workType === type).reduce((n, p) => n + p.contractValue, 0),
        })),
    );

    const columns: ColumnDef<Project>[] = [
        { id: 'name', accessorFn: (p) => p.name, header: 'Project', cell: ({ row }) => renderSnippet(nameCell, row.original), enableHiding: false },
        {
            id: 'progress',
            accessorFn: (p) => p.physical,
            header: 'Progress',
            cell: ({ row }) => renderSnippet(progressCell, row.original),
            meta: { class: 'w-40' },
        },
        {
            id: 'health',
            accessorFn: (p) => scheduleHealth(p, today),
            header: 'Health',
            filterFn: facetFilter,
            cell: ({ getValue }) => renderSnippet(healthCell, getValue<keyof typeof healthLabel>()),
        },
        { id: 'stage', accessorFn: (p) => STAGE_LABELS[p.stage], header: 'Stage', filterFn: facetFilter },
        {
            id: 'contract',
            accessorFn: (p) => p.contractValue,
            header: 'Contract',
            cell: ({ getValue }) => formatRupiahShort(getValue<number>()),
            meta: { class: 'text-right tabular-nums' },
        },
        {
            id: 'margin',
            accessorFn: (p) => contractBreakdown(p).margin,
            header: 'Margin',
            cell: ({ getValue }) => `${Math.round(getValue<number>() * 1000) / 10}%`,
            meta: { class: 'text-right tabular-nums' },
        },
        {
            id: 'cash',
            accessorFn: (p) => cashPosition(p).net,
            header: 'Cash',
            cell: ({ getValue }) => renderSnippet(cashCell, getValue<number>()),
            meta: { class: 'text-right tabular-nums' },
        },
    ];
</script>

{#snippet nameCell(p: Project)}
    <span class="block font-medium">{p.name}</span>
    <span class="text-xs text-muted-foreground">{p.client} · {p.region}</span>
{/snippet}

{#snippet progressCell(p: Project)}
    <div class="flex items-center gap-2">
        <div class="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full bg-primary" style="width: {p.physical}%"></div>
        </div>
        <span class="w-8 text-right text-xs tabular-nums">{p.physical}%</span>
    </div>
{/snippet}

{#snippet healthCell(health: keyof typeof healthLabel)}
    <Badge variant={health === 'late' || health === 'behind' ? 'destructive' : 'secondary'}>{healthLabel[health]}</Badge>
{/snippet}

{#snippet cashCell(value: number)}
    <span class={cn(value < 0 && 'text-destructive')}>{formatRupiahShort(value)}</span>
{/snippet}

<div class="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
    <StatCard
        label="Pipeline (prospect + bidding)"
        value={formatRupiahShort(summary.pipelineValue)}
        hint="{summary.byTender.prospect + summary.byTender.bidding} projects"
    />
    <StatCard label="Won contracts" value={formatRupiahShort(summary.wonValue)} tone="primary" hint="{summary.byTender.won} projects" />
    <StatCard label="Win rate" value={`${Math.round(summary.winRate * 100)}%`} hint={`${summary.byTender.won} won / ${summary.byTender.lost} lost`} />
    <StatCard label="Projected profit (our share)" value={formatRupiahShort(summary.projectedProfit)} tone="good" />
    <StatCard label="Billable now" value={formatRupiahShort(summary.receivable)} hint={`${formatRupiahShort(summary.received)} received`} />
    <StatCard label="Past planned end" value={String(late)} tone={late > 0 ? 'bad' : 'good'} hint="open projects" />
</div>

<div class="grid gap-4 lg:grid-cols-2">
    <Card>
        <CardHeader>
            <CardTitle>Projects by stage</CardTitle>
            <CardDescription>All {construction.data.projects.length} projects in the register.</CardDescription>
        </CardHeader>
        <CardContent><DonutChart entries={byStage} centerLabel="Projects" ariaLabel="Projects by stage" /></CardContent>
    </Card>
    <Card>
        <CardHeader>
            <CardTitle>Won value by work type</CardTitle>
            <CardDescription>Contract value of won projects.</CardDescription>
        </CardHeader>
        <CardContent>
            <DonutChart entries={byType} format={formatRupiahShort} centerLabel="Won" ariaLabel="Won contract value by work type" />
        </CardContent>
    </Card>
</div>

<Card>
    <CardHeader>
        <CardTitle>Running projects</CardTitle>
        <CardDescription>
            Won and not yet complete, behind-schedule first. Health compares physical progress with elapsed time; click a row to open the project.
        </CardDescription>
    </CardHeader>
    <CardContent>
        <DataTable
            data={running}
            {columns}
            facets={[
                { column: 'health', title: 'Health', label: (v) => healthLabel[v as keyof typeof healthLabel] },
                { column: 'stage', title: 'Stage' },
            ]}
            getRowId={(p) => p.id}
            initialSorting={[{ id: 'health', desc: false }]}
            storageKey="construction-running"
            searchPlaceholder="Search running projects…"
            onrowclick={(p) => {
                construction.select(p.id);
                goto('/portfolio/construction/projects');
            }}
        />
    </CardContent>
</Card>
