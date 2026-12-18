<script lang="ts">
    import Gantt, { type GanttRow } from '#lib/components/gantt.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { dayNumber, fromDayNumber } from '#lib/portfolio/charts.ts';
    import { DEPT_TEMPLATES, deptProgress, deptRange, deptStatus, jobProgress, lateDepartments } from '#lib/portfolio/epc.ts';
    import { epc, todayIso } from '#lib/portfolio/epc-store.svelte.ts';

    const today = todayIso();
    let showClosed = $state(false);
    // Open the first unfinished job so the department breakdown is visible straight away.
    let expanded = $state<Record<number, boolean>>({ [epc.data.jobs.find((job) => !job.closed)?.id ?? 0]: true });
    const jobs = $derived(epc.data.jobs.filter((job) => showClosed || !job.closed));
    const allOpen = $derived(jobs.length > 0 && jobs.every((job) => expanded[job.id]));

    const range = $derived.by(() => {
        const days = jobs.flatMap((job) => job.steps.flatMap((s) => [dayNumber(s.start), dayNumber(s.end)]));

        if (days.length === 0) {
            return { start: today, end: fromDayNumber(dayNumber(today) + 30) };
        }

        return { start: fromDayNumber(Math.min(...days) - 2), end: fromDayNumber(Math.max(...days) + 3) };
    });

    const rows = $derived(
        jobs.flatMap((job): GanttRow[] => {
            const late = lateDepartments(job, today).length;
            const summary: GanttRow = {
                id: `job-${job.id}`,
                label: `${expanded[job.id] ? '▾' : '▸'} ${job.code}`,
                sublabel: job.name,
                level: 0,
                marker: job.deadline,
                bars: [
                    {
                        start: job.steps[0].start,
                        end: job.steps[job.steps.length - 1].end,
                        progress: jobProgress(job),
                        status: job.closed ? 'done' : late > 0 ? 'late' : 'in-progress',
                        title: job.name,
                    },
                ],
            };

            if (!expanded[job.id]) {
                return [summary];
            }

            return [
                summary,
                ...DEPT_TEMPLATES.map((dept): GanttRow => {
                    const { start, end } = deptRange(job, dept.id);

                    return {
                        id: `job-${job.id}-${dept.id}`,
                        label: dept.name,
                        level: 1,
                        bars: [{ start, end, progress: deptProgress(job, dept.id), status: deptStatus(job, dept.id, today), title: dept.name }],
                    };
                }),
            ];
        }),
    );

    function toggle(row: GanttRow) {
        const id = Number(/^job-(\d+)$/.exec(row.id)?.[1]);

        if (id) {
            expanded = { ...expanded, [id]: !expanded[id] };
        }
    }
</script>

<Card>
    <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
            <CardTitle>Timeline</CardTitle>
            <CardDescription>
                Planned schedule per job and department. Filled part = weighted progress, red line = today, dashed line = delivery date.
            </CardDescription>
        </div>
        <div class="flex items-center gap-3">
            <div class="flex items-center gap-2">
                <Checkbox id="closed-t" bind:checked={showClosed} />
                <Label for="closed-t" class="text-sm">Closed</Label>
            </div>
            <Button size="sm" variant="outline" onclick={() => (expanded = Object.fromEntries(jobs.map((job) => [job.id, !allOpen])))}>
                {allOpen ? 'Collapse all' : 'Expand all'}
            </Button>
        </div>
    </CardHeader>
    <CardContent class="px-0">
        <Gantt {rows} {range} {today} onrowclick={toggle} />
    </CardContent>
</Card>
