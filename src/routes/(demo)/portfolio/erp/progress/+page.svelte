<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { DEPT_TEMPLATES, deptProgress, deptStatus, jobProgress, type DeptStatus } from '#lib/portfolio/epc.ts';
    import { epc, todayIso } from '#lib/portfolio/epc-store.svelte.ts';
    import { cn } from '#lib/utils.ts';

    const today = todayIso();
    let showClosed = $state(false);
    const jobs = $derived(epc.data.jobs.filter((job) => showClosed || !job.closed));
    const cell: Record<DeptStatus, string> = {
        done: 'bg-primary text-primary-foreground',
        'in-progress': 'bg-primary/15 text-foreground',
        'at-risk': 'bg-amber-500/25 text-foreground',
        late: 'bg-destructive/25 text-destructive',
        'not-started': 'bg-muted text-muted-foreground',
    };
    const legend: [DeptStatus, string][] = [
        ['done', 'Done'],
        ['in-progress', 'On plan'],
        ['at-risk', 'Behind plan'],
        ['late', 'Past deadline'],
        ['not-started', 'Not started'],
    ];
    const short = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

    const deptSummary = $derived(
        DEPT_TEMPLATES.map((dept) => {
            const statuses = jobs.map((job) => deptStatus(job, dept.id, today));

            return {
                dept,
                late: statuses.filter((s) => s === 'late').length,
                active: statuses.filter((s) => s === 'in-progress' || s === 'at-risk').length,
            };
        }),
    );
</script>

<div class="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
    {#each deptSummary as { dept, late, active } (dept.id)}
        <div class="rounded-2xl border bg-card p-3">
            <p class="truncate text-xs text-muted-foreground">{dept.name}</p>
            <p class="text-lg font-semibold">{active} <span class="text-xs font-normal text-muted-foreground">active</span></p>
            {#if late > 0}<Badge variant="destructive">{late} late</Badge>{/if}
        </div>
    {/each}
</div>

<Card>
    <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
            <CardTitle>Job × department progress</CardTitle>
            <CardDescription>Weighted step completion per department, with the department deadline. Click a row to open the job.</CardDescription>
        </div>
        <div class="flex items-center gap-2">
            <Checkbox id="closed" bind:checked={showClosed} />
            <Label for="closed" class="text-sm">Show closed jobs</Label>
        </div>
    </CardHeader>
    <CardContent class="space-y-3">
        <div class="flex flex-wrap gap-3 text-xs">
            {#each legend as [status, label] (status)}
                <span class="flex items-center gap-1.5"><span class={cn('size-3 rounded', cell[status])}></span>{label}</span>
            {/each}
        </div>
        <div class="overflow-x-auto">
            <table class="w-full min-w-[60rem] border-separate border-spacing-1 text-sm">
                <thead>
                    <tr class="text-xs text-muted-foreground">
                        <th class="w-64 px-2 text-left font-medium">Job</th>
                        {#each DEPT_TEMPLATES as dept (dept.id)}
                            <th class="px-1 text-center font-medium">{dept.name}</th>
                        {/each}
                        <th class="px-1 text-center font-medium">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {#each jobs as job (job.id)}
                        <tr>
                            <td class="px-2">
                                <a href="/portfolio/erp/jobs" onclick={() => (epc.data.selectedJobId = job.id)} class="block hover:text-primary">
                                    <span class="font-mono text-xs text-muted-foreground">{job.code}</span>
                                    <span class="block truncate font-medium">{job.name}</span>
                                </a>
                            </td>
                            {#each DEPT_TEMPLATES as dept (dept.id)}
                                {@const status = deptStatus(job, dept.id, today)}
                                <td class={cn('rounded-lg px-1 py-1.5 text-center', cell[status])} title="{dept.name}: {status}">
                                    <span class="block font-semibold tabular-nums">{Math.round(deptProgress(job, dept.id) * 100)}%</span>
                                    <span class="block text-[10px] opacity-80">{short(job.deptDeadlines[dept.id])}</span>
                                </td>
                            {/each}
                            <td class="rounded-lg bg-muted/50 px-1 text-center font-semibold tabular-nums">{Math.round(jobProgress(job) * 100)}%</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>
    </CardContent>
</Card>
