<script lang="ts">
    import ProjectPicker from '#lib/components/project-picker.svelte';
    import StatCard from '#lib/components/stat-card.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { billingSchedule, cashPosition } from '#lib/portfolio/construction.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { ReceiptIcon } from 'phosphor-svelte';

    const project = $derived(construction.project);
    const terms = $derived(billingSchedule(project));
    const cash = $derived(cashPosition(project));
</script>

<ProjectPicker />

<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <StatCard label="Received" value={formatRupiah(cash.received)} tone="primary" />
    <StatCard label="Billable now" value={formatRupiah(cash.receivable)} />
    <StatCard label="Spent" value={formatRupiah(cash.spent)} />
    <StatCard label="Cash position" value={formatRupiah(cash.net)} tone={cash.net < 0 ? 'bad' : 'good'} />
</div>

<Card>
    <CardHeader>
        <CardTitle>Progress billing · {project.name}</CardTitle>
        <CardDescription>Terms unlock with physical progress ({project.physical}% now). Amounts include PPN.</CardDescription>
    </CardHeader>
    <CardContent class="space-y-2">
        {#each terms as term, index (term.id)}
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
                <div>
                    <p class="font-medium">{term.label} · {term.percent}%</p>
                    <p class="text-xs text-muted-foreground">Unlocks at {term.atProgress}% progress</p>
                </div>
                <div class="flex items-center gap-2">
                    <span class="tabular-nums">{formatRupiah(term.amount)}</span>
                    {#if term.paid}
                        <Badge>Paid</Badge>
                    {:else if term.billable}
                        <Button size="sm" onclick={() => construction.update((p) => (p.terms[index].paid = true))}>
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
