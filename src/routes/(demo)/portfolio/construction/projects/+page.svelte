<script lang="ts">
    import ProjectPicker from '#lib/components/project-picker.svelte';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { contractBreakdown, type TenderStatus } from '#lib/portfolio/construction.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { cn } from '#lib/utils.ts';

    const project = $derived(construction.project);
    const breakdown = $derived(contractBreakdown(project));
    const tenderItems: { value: TenderStatus; label: string }[] = [
        { value: 'prospect', label: 'Prospect' },
        { value: 'bidding', label: 'Bidding' },
        { value: 'won', label: 'Won' },
        { value: 'lost', label: 'Lost' },
    ];
</script>

<ProjectPicker />

<Card>
    <CardHeader>
        <CardTitle>{project.name}</CardTitle>
        <CardDescription>
            {project.client} · {project.region} · {project.startDate} – {project.deadline} · {project.cooperation === 'joint'
                ? `Joint project, our share ${project.ourShare}%`
                : 'Own project'}
        </CardDescription>
    </CardHeader>
    <CardContent class="space-y-6">
        <div class="grid gap-4 sm:grid-cols-3">
            <div class="grid gap-1">
                <Label class="text-xs">Tender status</Label>
                <Select
                    value={project.tender}
                    items={tenderItems}
                    onValueChange={(v) => construction.update((p) => (p.tender = v as TenderStatus))}
                    class="w-full"
                    aria-label="Tender status"
                />
            </div>
            <div class="grid gap-1 sm:col-span-2">
                <Label class="text-xs" for="physical">
                    Physical progress: {project.physical}% {project.tender !== 'won' ? '(won projects only)' : ''}
                </Label>
                <input
                    id="physical"
                    type="range"
                    min="0"
                    max="100"
                    value={project.physical}
                    disabled={project.tender !== 'won'}
                    oninput={(e) => construction.update((p) => (p.physical = Number(e.currentTarget.value)))}
                    class="w-full accent-(--primary)"
                />
            </div>
        </div>

        <div class="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            <div class="flex justify-between">
                <span class="text-muted-foreground">Contract (as signed)</span><span class="tabular-nums">{formatRupiah(project.contractValue)}</span>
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
                <span class="text-muted-foreground">Final PPh {String(project.pphPercent).replace('.', ',')}%</span><span class="tabular-nums">
                    -{formatRupiah(breakdown.pph)}
                </span>
            </div>
            <div class="flex justify-between">
                <span class="text-muted-foreground">Budgeted cost</span><span class="tabular-nums">-{formatRupiah(breakdown.projectedCost)}</span>
            </div>
            <div class="flex justify-between font-semibold">
                <span>Projected profit ({Math.round(breakdown.margin * 1000) / 10}%)</span>
                <span class={cn('tabular-nums', breakdown.projectedProfit < 0 ? 'text-destructive' : 'text-primary')}>
                    {formatRupiah(breakdown.projectedProfit)}
                </span>
            </div>
            {#if project.cooperation === 'joint'}
                <div class="flex justify-between sm:col-start-2">
                    <span class="text-muted-foreground">Our share</span><span class="tabular-nums">{formatRupiah(breakdown.ourProfit)}</span>
                </div>
            {/if}
        </div>
    </CardContent>
</Card>
