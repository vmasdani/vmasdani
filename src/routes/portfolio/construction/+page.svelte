<script lang="ts">
    import DemoShell from '#lib/components/demo-shell.svelte';
    import StatCard from '#lib/components/stat-card.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import {
        billingSchedule,
        budgetByCategory,
        cashPosition,
        contractBreakdown,
        recap,
        scheduleHealth,
        seedProjects,
        type BudgetCategory,
        type Project,
        type TenderStatus,
    } from '#lib/portfolio/construction.ts';
    import { formatRupiah, formatRupiahShort } from '#lib/portfolio/money.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { cn } from '#lib/utils.ts';
    import { PlusIcon, ReceiptIcon } from 'phosphor-svelte';

    let projects = $state<Project[]>(seedProjects());
    let selectedId = $state('p1');

    persisted(
        'portfolio-construction',
        () => projects,
        (value) => (projects = value),
    );

    const today = new Date().toISOString().slice(0, 10);
    const summary = $derived(recap(projects));
    const project = $derived(projects.find((p) => p.id === selectedId) ?? projects[0]);
    const breakdown = $derived(contractBreakdown(project));
    const categories = $derived(budgetByCategory(project.budget));
    const terms = $derived(billingSchedule(project));
    const cash = $derived(cashPosition(project));

    const tenderItems: { value: TenderStatus; label: string }[] = [
        { value: 'prospect', label: 'Prospect' },
        { value: 'bidding', label: 'Bidding' },
        { value: 'won', label: 'Won' },
        { value: 'lost', label: 'Lost' },
    ];
    const tenderVariant: Record<TenderStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        prospect: 'outline',
        bidding: 'secondary',
        won: 'default',
        lost: 'destructive',
    };
    const healthLabel = { 'on-track': 'On track', behind: 'Behind', late: 'Late', done: 'Done' };
    const categoryItems: { value: BudgetCategory; label: string }[] = ['Material', 'Labor', 'Equipment', 'Subcontract', 'Overhead'].map((c) => ({
        value: c as BudgetCategory,
        label: c,
    }));

    function update(change: (p: Project) => void) {
        const index = projects.findIndex((p) => p.id === project.id);
        change(projects[index]);
        projects[index].progress = projects[index].physical >= 100 ? 'handover' : projects[index].physical > 0 ? 'in-progress' : 'not-started';
    }

    // Budget line form
    let lineCategory = $state<BudgetCategory>('Material');
    let lineDescription = $state('');
    let lineProjected = $state(100_000_000);

    function addBudgetLine() {
        if (lineDescription.trim() === '') {
            return;
        }

        update((p) =>
            p.budget.push({
                id: crypto.randomUUID(),
                category: lineCategory,
                description: lineDescription.trim(),
                projected: lineProjected,
                realized: 0,
            }),
        );
        lineDescription = '';
    }

    // New prospect form
    let newName = $state('');
    let newClient = $state('');
    let newValue = $state(1_000_000_000);

    function addProspect() {
        if (newName.trim() === '') {
            return;
        }

        const template = seedProjects()[4];
        const id = crypto.randomUUID();
        projects.push({
            ...template,
            id,
            name: newName.trim(),
            client: newClient.trim() || 'New client',
            contractValue: newValue,
            startDate: today,
            budget: [],
        });
        selectedId = id;
        newName = '';
        newClient = '';
    }
</script>

<DemoShell slug="construction" onreset={() => ((projects = seedProjects()), (selectedId = 'p1'))}>
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Pipeline (prospect + bidding)" value={formatRupiahShort(summary.pipelineValue)} />
        <StatCard label="Won contracts" value={formatRupiahShort(summary.wonValue)} tone="primary" />
        <StatCard
            label="Win rate"
            value={`${Math.round(summary.winRate * 100)}%`}
            hint={`${summary.byTender.won} won / ${summary.byTender.lost} lost`}
        />
        <StatCard label="Projected profit (our share)" value={formatRupiahShort(summary.projectedProfit)} tone="good" />
        <StatCard label="Billable now" value={formatRupiahShort(summary.receivable)} hint={`${formatRupiahShort(summary.received)} received`} />
    </div>

    <div class="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <div class="space-y-2">
            {#each projects as p (p.id)}
                {@const health = scheduleHealth(p, today)}
                <button
                    type="button"
                    onclick={() => (selectedId = p.id)}
                    class={cn(
                        'w-full rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/60',
                        p.id === project.id && 'border-primary ring-1 ring-primary',
                    )}
                >
                    <div class="flex items-start justify-between gap-2">
                        <span class="text-sm font-medium">{p.name}</span>
                        <Badge variant={tenderVariant[p.tender]}>{p.tender}</Badge>
                    </div>
                    <p class="mt-1 text-xs text-muted-foreground">{p.client} · {p.region}</p>
                    <div class="mt-2 flex items-center justify-between text-xs">
                        <span class="tabular-nums">{formatRupiahShort(p.contractValue)}</span>
                        {#if p.tender === 'won'}
                            <span class={cn(health === 'late' || health === 'behind' ? 'text-destructive' : 'text-muted-foreground')}>
                                {p.physical}% · {healthLabel[health]}
                            </span>
                        {/if}
                    </div>
                    {#if p.tender === 'won'}
                        <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                            <div class="h-full bg-primary" style="width: {p.physical}%"></div>
                        </div>
                    {/if}
                </button>
            {/each}

            <Card size="sm">
                <CardContent class="space-y-2">
                    <p class="text-sm font-medium">New prospect</p>
                    <Input bind:value={newName} placeholder="Project name" aria-label="Project name" />
                    <Input bind:value={newClient} placeholder="Client" aria-label="Client" />
                    <Input type="number" step={10_000_000} bind:value={() => newValue, (v) => (newValue = Number(v))} aria-label="Contract value" />
                    <Button size="sm" class="w-full" onclick={addProspect}><PlusIcon /> Add to pipeline</Button>
                </CardContent>
            </Card>
        </div>

        <div class="min-w-0 space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>{project.name}</CardTitle>
                    <CardDescription>
                        {project.client} · {project.region} · {project.startDate} → {project.deadline} · {project.cooperation === 'joint'
                            ? `Joint project, our share ${project.ourShare}%`
                            : 'Own project'}
                    </CardDescription>
                </CardHeader>
                <CardContent class="space-y-4">
                    <div class="grid gap-3 sm:grid-cols-3">
                        <div class="grid gap-1">
                            <Label class="text-xs">Tender status</Label>
                            <Select
                                value={project.tender}
                                items={tenderItems}
                                onValueChange={(v) => update((p) => (p.tender = v as TenderStatus))}
                                class="w-full"
                                aria-label="Tender status"
                            />
                        </div>
                        <div class="grid gap-1 sm:col-span-2">
                            <Label class="text-xs" for="physical">Physical progress: {project.physical}%</Label>
                            <input
                                id="physical"
                                type="range"
                                min="0"
                                max="100"
                                step="1"
                                value={project.physical}
                                disabled={project.tender !== 'won'}
                                oninput={(e) => update((p) => (p.physical = Number(e.currentTarget.value)))}
                                class="w-full accent-(--primary)"
                            />
                        </div>
                    </div>

                    <div class="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                        <div class="flex justify-between">
                            <span class="text-muted-foreground">Contract (as signed)</span><span class="tabular-nums">
                                {formatRupiah(project.contractValue)}
                            </span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-muted-foreground">PPN {project.ppnPercent}% {project.includesPpn ? '(included)' : '(added)'}</span><span
                                class="tabular-nums"
                            >
                                {formatRupiah(breakdown.ppn)}
                            </span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-muted-foreground">Base (DPP)</span><span class="tabular-nums">{formatRupiah(breakdown.base)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-muted-foreground">Final PPh {String(project.pphPercent).replace('.', ',')}%</span><span
                                class="tabular-nums"
                            >
                                -{formatRupiah(breakdown.pph)}
                            </span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-muted-foreground">Budgeted cost</span><span class="tabular-nums">
                                -{formatRupiah(breakdown.projectedCost)}
                            </span>
                        </div>
                        <div class="flex justify-between font-semibold">
                            <span>Projected profit ({Math.round(breakdown.margin * 1000) / 10}%)</span>
                            <span class={cn('tabular-nums', breakdown.projectedProfit < 0 ? 'text-destructive' : 'text-primary')}>
                                {formatRupiah(breakdown.projectedProfit)}
                            </span>
                        </div>
                        {#if project.cooperation === 'joint'}
                            <div class="flex justify-between sm:col-start-2">
                                <span class="text-muted-foreground">Our share</span><span class="tabular-nums">
                                    {formatRupiah(breakdown.ourProfit)}
                                </span>
                            </div>
                        {/if}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Budget plan vs realization</CardTitle>
                    <CardDescription>
                        Realized {formatRupiah(breakdown.realizedCost)} of {formatRupiah(breakdown.projectedCost)}. Edit realized amounts as invoices
                        come in.
                    </CardDescription>
                </CardHeader>
                <CardContent class="space-y-4">
                    <div class="space-y-2">
                        {#each categories as row (row.category)}
                            <div class="space-y-1">
                                <div class="flex justify-between text-xs">
                                    <span>{row.category}</span>
                                    <span class={cn('tabular-nums', row.variance < 0 ? 'text-destructive' : 'text-muted-foreground')}>
                                        {Math.round(row.usage * 100)}% · {row.variance < 0 ? 'over by' : 'left'}
                                        {formatRupiahShort(Math.abs(row.variance))}
                                    </span>
                                </div>
                                <div class="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        class={cn('h-full', row.usage > 1 ? 'bg-destructive' : 'bg-primary')}
                                        style="width: {Math.min(100, row.usage * 100)}%"
                                    ></div>
                                </div>
                            </div>
                        {:else}
                            <p class="text-sm text-muted-foreground">No budget lines yet.</p>
                        {/each}
                    </div>

                    <div class="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead class="text-right">Projected</TableHead>
                                    <TableHead class="text-right">Realized</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {#each project.budget as item, index (item.id)}
                                    <TableRow>
                                        <TableCell><Badge variant="outline">{item.category}</Badge></TableCell>
                                        <TableCell>{item.description}</TableCell>
                                        <TableCell class="text-right tabular-nums">{formatRupiah(item.projected)}</TableCell>
                                        <TableCell class="text-right">
                                            <Input
                                                type="number"
                                                step={5_000_000}
                                                class={cn(
                                                    'ml-auto h-7 w-40 text-right tabular-nums',
                                                    item.realized > item.projected && 'text-destructive',
                                                )}
                                                value={item.realized}
                                                aria-label="Realized amount"
                                                onchange={(e) =>
                                                    update((p) => (p.budget[index].realized = Math.max(0, Number(e.currentTarget.value) || 0)))}
                                            />
                                        </TableCell>
                                    </TableRow>
                                {/each}
                            </TableBody>
                        </Table>
                    </div>

                    <div class="grid items-end gap-2 sm:grid-cols-[9rem_1fr_10rem_auto]">
                        <Select bind:value={lineCategory} items={categoryItems} class="w-full" aria-label="Category" />
                        <Input bind:value={lineDescription} placeholder="Description" aria-label="Description" />
                        <Input
                            type="number"
                            step={5_000_000}
                            bind:value={() => lineProjected, (v) => (lineProjected = Number(v))}
                            aria-label="Projected amount"
                        />
                        <Button variant="outline" onclick={addBudgetLine}><PlusIcon /> Add line</Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Progress billing</CardTitle>
                    <CardDescription>
                        Terms unlock with physical progress. Received {formatRupiah(cash.received)} · spent {formatRupiah(cash.spent)} · cash
                        <span class={cash.net < 0 ? 'text-destructive' : 'text-primary'}>{formatRupiah(cash.net)}</span>
                    </CardDescription>
                </CardHeader>
                <CardContent class="space-y-2">
                    {#each terms as term, index (term.id)}
                        <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
                            <div>
                                <p class="font-medium">{term.label} · {term.percent}%</p>
                                <p class="text-xs text-muted-foreground">Unlocks at {term.atProgress}% progress</p>
                            </div>
                            <div class="flex items-center gap-2">
                                <span class="tabular-nums">{formatRupiah(term.amount)}</span>
                                {#if term.paid}
                                    <Badge>Paid</Badge>
                                {:else if term.billable}
                                    <Button size="sm" onclick={() => update((p) => (p.terms[index].paid = true))}>
                                        <ReceiptIcon /> Invoice & mark paid
                                    </Button>
                                {:else}
                                    <Badge variant="outline">Locked</Badge>
                                {/if}
                            </div>
                        </div>
                    {/each}
                </CardContent>
            </Card>
        </div>
    </div>
</DemoShell>
