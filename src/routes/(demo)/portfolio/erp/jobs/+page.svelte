<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import {
        currentStage,
        DEPT_TEMPLATES,
        deptProgress,
        deptStatus,
        jobProgress,
        lateDepartments,
        type DeptStatus,
        type Priority,
    } from '#lib/portfolio/epc.ts';
    import { epc, todayIso } from '#lib/portfolio/epc-store.svelte.ts';
    import { cn } from '#lib/utils.ts';
    import { PlusIcon } from 'phosphor-svelte';

    const today = todayIso();
    const job = $derived(epc.job ?? epc.data.jobs[0]);
    const userName = (id: number | null) => epc.data.users.find((u) => u.id === id)?.name ?? '—';
    const date = (iso: string) =>
        new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const statusVariant: Record<DeptStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        done: 'default',
        late: 'destructive',
        'at-risk': 'secondary',
        'in-progress': 'secondary',
        'not-started': 'outline',
    };
    const statusLabel: Record<DeptStatus, string> = {
        done: 'Done',
        late: 'Late',
        'at-risk': 'At risk',
        'in-progress': 'In progress',
        'not-started': 'Not started',
    };
    const priorityVariant: Record<Priority, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        Urgent: 'destructive',
        High: 'default',
        Normal: 'secondary',
        Low: 'outline',
    };

    // New job form
    let showForm = $state(false);
    let name = $state('');
    let customer = $state('');
    let category = $state('LV switchgear');
    let panels = $state(4);
    let priority = $state<Priority>('Normal');
    let start = $state(today);
    const categories = ['LV switchgear', 'MV switchgear', 'Control panel', 'Smart rack', 'ATS / AMF', 'Distribution panel', 'Power quality'].map(
        (c) => ({ value: c, label: c }),
    );
    const priorities = (['Low', 'Normal', 'High', 'Urgent'] as Priority[]).map((p) => ({ value: p, label: p }));

    function create() {
        if (epc.create({ name, customer, category, panels, priority, start })) {
            showForm = false;
            name = '';
            customer = '';
        }
    }
</script>

<Card>
    <CardHeader class="flex flex-row items-center justify-between gap-2">
        <div>
            <CardTitle>Jobs</CardTitle>
            <CardDescription>Click a job to open its department checklist.</CardDescription>
        </div>
        <Button size="sm" onclick={() => (showForm = !showForm)}><PlusIcon /> New job</Button>
    </CardHeader>
    <CardContent class="space-y-4">
        {#if showForm}
            <div class="grid gap-3 rounded-xl border p-3 sm:grid-cols-3">
                <div class="grid gap-1 sm:col-span-2">
                    <Label class="text-xs">Job name</Label><Input bind:value={name} placeholder="e.g. LVMDP 1600A, warehouse" />
                </div>
                <div class="grid gap-1"><Label class="text-xs">Customer</Label><Input bind:value={customer} placeholder="e.g. PT Contoh" /></div>
                <div class="grid gap-1">
                    <Label class="text-xs">Category</Label><Select bind:value={category} items={categories} class="w-full" aria-label="Category" />
                </div>
                <div class="grid gap-1">
                    <Label class="text-xs">Panels</Label><Input
                        type="number"
                        min={1}
                        max={40}
                        bind:value={() => panels, (v) => (panels = Math.max(1, Number(v) || 1))}
                    />
                </div>
                <div class="grid gap-1">
                    <Label class="text-xs">Priority</Label><Select bind:value={priority} items={priorities} class="w-full" aria-label="Priority" />
                </div>
                <div class="grid gap-1"><Label class="text-xs">KOM / start date</Label><Input type="date" bind:value={start} /></div>
                <div class="flex items-end sm:col-span-2">
                    <Button onclick={create}>Plan job from department templates</Button>
                </div>
            </div>
        {/if}

        <div class="overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Job</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Stage</TableHead>
                        <TableHead class="w-44">Progress</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Delivery</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {#each epc.data.jobs as row (row.id)}
                        {@const late = lateDepartments(row, today).length}
                        <TableRow
                            class={cn('cursor-pointer', row.id === job?.id && 'bg-primary/10')}
                            onclick={() => (epc.data.selectedJobId = row.id)}
                        >
                            <TableCell>
                                <span class="font-mono text-xs text-muted-foreground">{row.code}</span>
                                <span class="block font-medium">{row.name}</span>
                            </TableCell>
                            <TableCell class="text-muted-foreground">{row.customer}</TableCell>
                            <TableCell>
                                <Badge variant={row.closed ? 'default' : 'outline'}>{currentStage(row)}</Badge>
                                {#if late > 0}<Badge variant="destructive" class="ml-1">{late} late</Badge>{/if}
                            </TableCell>
                            <TableCell>
                                <div class="flex items-center gap-2">
                                    <div class="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                        <div class="h-full rounded-full bg-primary" style="width: {jobProgress(row) * 100}%"></div>
                                    </div>
                                    <span class="w-9 text-right text-xs tabular-nums">{Math.round(jobProgress(row) * 100)}%</span>
                                </div>
                            </TableCell>
                            <TableCell><Badge variant={priorityVariant[row.priority]}>{row.priority}</Badge></TableCell>
                            <TableCell class="text-xs tabular-nums">{row.deadline}</TableCell>
                        </TableRow>
                    {/each}
                </TableBody>
            </Table>
        </div>
    </CardContent>
</Card>

{#if job}
    <Card>
        <CardHeader>
            <CardTitle>{job.code} · {job.name}</CardTitle>
            <CardDescription>
                {job.customer} · {job.poNumber} · {job.category} · {job.panels} panel{job.panels > 1 ? 's' : ''} · KOM {job.jobDate} · delivery {job.deadline}
                ·
                <strong class="text-foreground">{Math.round(jobProgress(job) * 100)}%</strong>
            </CardDescription>
        </CardHeader>
        <CardContent class="grid gap-3 xl:grid-cols-2">
            {#each DEPT_TEMPLATES as dept (dept.id)}
                {@const status = deptStatus(job, dept.id, today)}
                {@const progress = deptProgress(job, dept.id)}
                {@const owners = epc.data.users.filter((u) => u.departmentId === dept.ownerId).map((u) => ({ value: String(u.id), label: u.name }))}
                <div class={cn('space-y-2 rounded-xl border p-3', status === 'late' && 'border-destructive/50')}>
                    <div class="flex items-center justify-between gap-2">
                        <p class="font-semibold">{dept.name}</p>
                        <div class="flex items-center gap-2 text-xs">
                            <span class="text-muted-foreground">due {date(job.deptDeadlines[dept.id])}</span>
                            <Badge variant={statusVariant[status]}>{statusLabel[status]}</Badge>
                        </div>
                    </div>
                    <div class="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                            class={cn('h-full rounded-full', status === 'late' ? 'bg-destructive' : 'bg-primary')}
                            style="width: {progress * 100}%"
                        ></div>
                    </div>
                    <ul class="space-y-1.5">
                        {#each job.steps.filter((s) => s.deptId === dept.id) as step (step.id)}
                            <li class="grid grid-cols-[auto_1fr_auto] items-center gap-2 text-sm">
                                <Checkbox
                                    checked={step.completedAt !== null}
                                    onCheckedChange={(checked) => (checked ? epc.complete(job.id, step.id) : epc.reopen(job.id, step.id))}
                                    aria-label="Complete {step.name}"
                                />
                                <span class="min-w-0">
                                    <span class={cn('block truncate', step.completedAt && 'text-muted-foreground line-through')}>{step.name}</span>
                                    <span class="text-[11px] text-muted-foreground">
                                        {date(step.start)} – {date(step.end)} · w{step.weight}
                                        {#if step.completedAt}· done {date(step.completedAt)}{/if}
                                    </span>
                                </span>
                                <Select
                                    value={step.picId === null ? '' : String(step.picId)}
                                    items={owners}
                                    onValueChange={(v) => epc.assign(job.id, step.id, v ? Number(v) : null)}
                                    size="sm"
                                    placeholder={userName(step.picId)}
                                    class="w-36"
                                    aria-label="PIC for {step.name}"
                                />
                            </li>
                        {/each}
                    </ul>
                </div>
            {/each}
        </CardContent>
    </Card>
{/if}
