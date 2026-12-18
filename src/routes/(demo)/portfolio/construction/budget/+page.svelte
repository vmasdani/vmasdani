<script lang="ts">
    import ProjectPicker from '#lib/components/project-picker.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { budgetByCategory, contractBreakdown, type BudgetCategory } from '#lib/portfolio/construction.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiah, formatRupiahShort } from '#lib/portfolio/money.ts';
    import { cn } from '#lib/utils.ts';
    import { PlusIcon } from 'phosphor-svelte';

    const project = $derived(construction.project);
    const breakdown = $derived(contractBreakdown(project));
    const categories = $derived(budgetByCategory(project.budget));
    const categoryItems = (['Material', 'Labor', 'Equipment', 'Subcontract', 'Overhead'] as BudgetCategory[]).map((c) => ({ value: c, label: c }));

    let category = $state<BudgetCategory>('Material');
    let description = $state('');
    let projected = $state(100_000_000);

    function addLine() {
        if (description.trim() === '') {
            return;
        }

        construction.update((p) => p.budget.push({ id: crypto.randomUUID(), category, description: description.trim(), projected, realized: 0 }));
        description = '';
    }
</script>

<ProjectPicker />

<Card>
    <CardHeader>
        <CardTitle>Budget plan vs realization</CardTitle>
        <CardDescription>
            Realized {formatRupiah(breakdown.realizedCost)} of {formatRupiah(breakdown.projectedCost)}. Edit realized amounts as invoices come in.
        </CardDescription>
    </CardHeader>
    <CardContent class="space-y-6">
        <div class="space-y-3">
            {#each categories as row (row.category)}
                <div class="space-y-1">
                    <div class="flex justify-between text-xs">
                        <span>{row.category}</span>
                        <span class={cn('tabular-nums', row.variance < 0 ? 'text-destructive' : 'text-muted-foreground')}>
                            {Math.round(row.usage * 100)}% · {row.variance < 0 ? 'over by' : 'left'}
                            {formatRupiahShort(Math.abs(row.variance))}
                        </span>
                    </div>
                    <div class="h-2.5 overflow-hidden rounded-full bg-muted">
                        <div
                            class={cn('h-full rounded-full', row.usage > 1 ? 'bg-destructive' : 'bg-primary')}
                            style="width: {Math.min(100, row.usage * 100)}%"
                        ></div>
                    </div>
                </div>
            {:else}
                <p class="text-muted-foreground">No budget lines yet.</p>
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
                                    class={cn('ml-auto h-8 w-40 text-right tabular-nums', item.realized > item.projected && 'text-destructive')}
                                    value={item.realized}
                                    aria-label="Realized amount"
                                    onchange={(e) =>
                                        construction.update((p) => (p.budget[index].realized = Math.max(0, Number(e.currentTarget.value) || 0)))}
                                />
                            </TableCell>
                        </TableRow>
                    {/each}
                </TableBody>
            </Table>
        </div>

        <div class="grid items-end gap-2 sm:grid-cols-[9rem_1fr_10rem_auto]">
            <Select bind:value={category} items={categoryItems} class="w-full" aria-label="Category" />
            <Input bind:value={description} placeholder="Description" aria-label="Description" />
            <Input type="number" step={5_000_000} bind:value={() => projected, (v) => (projected = Number(v))} aria-label="Projected amount" />
            <Button variant="outline" onclick={addLine}><PlusIcon /> Add line</Button>
        </div>
    </CardContent>
</Card>
