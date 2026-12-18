<script lang="ts">
    import DonutChart from '#lib/components/donut-chart.svelte';
    import StatCard from '#lib/components/stat-card.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { currentStage, DEPT_TEMPLATES, jobProgress, lateDepartments } from '#lib/portfolio/epc.ts';
    import { epc, todayIso } from '#lib/portfolio/epc-store.svelte.ts';
    import { belowReorder, poTotal, stockLevels } from '#lib/portfolio/erp.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { ArrowRightIcon } from 'phosphor-svelte';

    const today = todayIso();
    const open = $derived(epc.data.jobs.filter((job) => !job.closed));
    const late = $derived(
        open
            .flatMap((job) => lateDepartments(job, today).map((deptId) => ({ job, dept: DEPT_TEMPLATES.find((d) => d.id === deptId)! })))
            .sort((a, b) => a.job.deptDeadlines[a.dept.id].localeCompare(b.job.deptDeadlines[b.dept.id])),
    );
    const avg = $derived(open.length === 0 ? 0 : open.reduce((n, job) => n + jobProgress(job), 0) / open.length);
    const dueSoon = $derived(open.filter((job) => job.deadline <= new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)));

    // Group stages so the pie stays readable.
    const STAGE_GROUP: Record<string, string> = {
        PPC: 'Engineering',
        Engineering: 'Engineering',
        Procurement: 'Procurement',
        Fabrication: 'Production',
        'Assembly & Wiring': 'Production',
        'QC / QA': 'QC & FAT',
        Installation: 'Site & closing',
        Closing: 'Site & closing',
        Done: 'Done',
    };
    const byStage = $derived(
        ['Engineering', 'Procurement', 'Production', 'QC & FAT', 'Site & closing', 'Done'].map((label) => ({
            label,
            value: epc.data.jobs.filter((job) => STAGE_GROUP[currentStage(job)] === label).length,
        })),
    );
    const levels = $derived(stockLevels(erp.data.moves));
    const lowStock = $derived(belowReorder(erp.data.items, levels));
    const pendingPo = $derived(erp.data.orders.filter((po) => po.status === 'submitted'));
</script>

<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <StatCard label="Open jobs" value={String(open.length)} hint="{epc.data.jobs.length - open.length} closed" />
    <StatCard label="Average progress" value="{Math.round(avg * 100)}%" tone="primary" />
    <StatCard label="Late department deadlines" value={String(late.length)} tone={late.length > 0 ? 'bad' : 'good'} />
    <StatCard label="Deliveries in 30 days" value={String(dueSoon.length)} />
</div>

<div class="grid gap-4 lg:grid-cols-2">
    <Card>
        <CardHeader>
            <CardTitle>Jobs by stage</CardTitle>
            <CardDescription>Stage = first department not yet complete.</CardDescription>
        </CardHeader>
        <CardContent>
            <DonutChart entries={byStage} centerLabel="Jobs" ariaLabel="Jobs by stage" />
        </CardContent>
    </Card>

    <Card>
        <CardHeader>
            <CardTitle>Late departments</CardTitle>
            <CardDescription>Past their deadline and not finished, oldest first.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-2">
            {#each late.slice(0, 5) as { job, dept } (job.id + dept.id)}
                <a
                    href="/portfolio/erp/jobs"
                    onclick={() => (epc.data.selectedJobId = job.id)}
                    class="flex items-center justify-between gap-2 rounded-xl border p-2.5 hover:border-primary"
                >
                    <span class="min-w-0">
                        <span class="block truncate font-medium">{job.code} · {job.name}</span>
                        <span class="text-xs text-muted-foreground">{dept.name} was due {job.deptDeadlines[dept.id]}</span>
                    </span>
                    <Badge variant="destructive">late</Badge>
                </a>
            {:else}
                <p class="text-muted-foreground">Nothing late. 🎉</p>
            {/each}
            <Button href="/portfolio/erp/progress" variant="outline" size="sm" class="mt-1">
                {late.length > 5 ? `${late.length - 5} more in department progress` : 'Department progress'}
                <ArrowRightIcon />
            </Button>
        </CardContent>
    </Card>
</div>

<Card>
    <CardHeader>
        <CardTitle>Supply chain</CardTitle>
        <CardDescription>Purchasing and stock for the panels.</CardDescription>
    </CardHeader>
    <CardContent class="grid gap-3 sm:grid-cols-3">
        <a href="/portfolio/erp/purchasing" class="rounded-xl border p-3 hover:border-primary">
            <p class="text-xs text-muted-foreground">POs awaiting approval</p>
            <p class="text-lg font-semibold">{pendingPo.length} · {formatRupiah(pendingPo.reduce((n, po) => n + poTotal(po), 0))}</p>
        </a>
        <a href="/portfolio/erp/inventory" class="rounded-xl border p-3 hover:border-primary">
            <p class="text-xs text-muted-foreground">Items at reorder point</p>
            <p class="text-lg font-semibold {lowStock.length > 0 ? 'text-destructive' : ''}">{lowStock.length}</p>
        </a>
        <a href="/portfolio/erp/production" class="rounded-xl border p-3 hover:border-primary">
            <p class="text-xs text-muted-foreground">Work orders</p>
            <p class="text-lg font-semibold">{erp.data.workOrders.length}</p>
        </a>
    </CardContent>
</Card>
