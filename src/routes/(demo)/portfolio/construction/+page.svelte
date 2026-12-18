<script lang="ts">
    import StatCard from '#lib/components/stat-card.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { cashPosition, contractBreakdown, recap, scheduleHealth } from '#lib/portfolio/construction.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiahShort } from '#lib/portfolio/money.ts';
    import { cn } from '#lib/utils.ts';

    const today = new Date().toISOString().slice(0, 10);
    const summary = $derived(recap(construction.data.projects));
    const won = $derived(construction.data.projects.filter((p) => p.tender === 'won'));
    const healthLabel = { 'on-track': 'On track', behind: 'Behind', late: 'Late', done: 'Done' };
</script>

<div class="grid grid-cols-2 gap-3 lg:grid-cols-5">
    <StatCard label="Pipeline (prospect + bidding)" value={formatRupiahShort(summary.pipelineValue)} />
    <StatCard label="Won contracts" value={formatRupiahShort(summary.wonValue)} tone="primary" />
    <StatCard label="Win rate" value={`${Math.round(summary.winRate * 100)}%`} hint={`${summary.byTender.won} won / ${summary.byTender.lost} lost`} />
    <StatCard label="Projected profit (our share)" value={formatRupiahShort(summary.projectedProfit)} tone="good" />
    <StatCard label="Billable now" value={formatRupiahShort(summary.receivable)} hint={`${formatRupiahShort(summary.received)} received`} />
</div>

<Card>
    <CardHeader>
        <CardTitle>Running projects</CardTitle>
        <CardDescription>Schedule health compares physical progress with elapsed time.</CardDescription>
    </CardHeader>
    <CardContent class="overflow-x-auto">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Health</TableHead>
                    <TableHead class="text-right">Contract</TableHead>
                    <TableHead class="text-right">Margin</TableHead>
                    <TableHead class="text-right">Cash</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {#each won as p (p.id)}
                    {@const health = scheduleHealth(p, today)}
                    {@const b = contractBreakdown(p)}
                    {@const cash = cashPosition(p)}
                    <TableRow>
                        <TableCell>
                            <a
                                href="/portfolio/construction/projects"
                                onclick={() => (construction.data.selectedId = p.id)}
                                class="font-medium hover:text-primary"
                            >
                                {p.name}
                            </a>
                            <p class="text-xs text-muted-foreground">{p.client} · {p.region}</p>
                        </TableCell>
                        <TableCell class="w-40">
                            <div class="flex items-center gap-2">
                                <div class="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                    <div class="h-full rounded-full bg-primary" style="width: {p.physical}%"></div>
                                </div>
                                <span class="text-xs tabular-nums">{p.physical}%</span>
                            </div>
                        </TableCell>
                        <TableCell>
                            <Badge variant={health === 'late' || health === 'behind' ? 'destructive' : 'secondary'}>{healthLabel[health]}</Badge>
                        </TableCell>
                        <TableCell class="text-right tabular-nums">{formatRupiahShort(p.contractValue)}</TableCell>
                        <TableCell class="text-right tabular-nums">{Math.round(b.margin * 1000) / 10}%</TableCell>
                        <TableCell class={cn('text-right tabular-nums', cash.net < 0 && 'text-destructive')}>{formatRupiahShort(cash.net)}</TableCell>
                    </TableRow>
                {/each}
            </TableBody>
        </Table>
    </CardContent>
</Card>
