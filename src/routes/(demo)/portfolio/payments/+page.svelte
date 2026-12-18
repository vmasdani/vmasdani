<script lang="ts">
    import StatCard from '#lib/components/stat-card.svelte';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { formatRupiah, formatRupiahShort } from '#lib/portfolio/money.ts';
    import { METHOD_LABELS, summarize, type Method } from '#lib/portfolio/payments.ts';
    import { payments } from '#lib/portfolio/payments-store.svelte.ts';

    const methods = Object.keys(METHOD_LABELS) as Method[];
    const summary = $derived(summarize(payments.data.transactions));
    const maxMethod = $derived(Math.max(1, ...Object.values(summary.byMethod)));

    // Paid volume per day for the last 7 days.
    const days = $derived.by(() => {
        const out: { label: string; amount: number }[] = [];

        for (let i = 6; i >= 0; i--) {
            const d = new Date(payments.now.getTime() - i * 86_400_000);
            const key = d.toISOString().slice(0, 10);
            const amount = payments.data.transactions
                .filter((tx) => tx.status === 'paid' && tx.paidAt?.slice(0, 10) === key)
                .reduce((n, tx) => n + tx.amount, 0);
            out.push({ label: d.toLocaleDateString('en-GB', { weekday: 'short' }), amount });
        }

        return out;
    });
    const maxDay = $derived(Math.max(1, ...days.map((d) => d.amount)));
</script>

<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <StatCard
        label="Paid volume (7 days)"
        value={formatRupiahShort(summary.gross)}
        tone="primary"
        hint="{summary.paidCount} paid of {summary.count}"
    />
    <StatCard label="Fee revenue" value={formatRupiah(summary.fees)} />
    <StatCard label="Net to merchants" value={formatRupiahShort(summary.net)} />
    <StatCard
        label="Success rate"
        value="{Math.round(summary.successRate * 100)}%"
        tone={summary.successRate > 0.75 ? 'good' : 'bad'}
        hint="Pending excluded"
    />
</div>

<div class="grid gap-4 lg:grid-cols-2">
    <Card>
        <CardHeader>
            <CardTitle>Paid volume per day</CardTitle>
            <CardDescription>Last 7 days</CardDescription>
        </CardHeader>
        <CardContent>
            <div class="flex h-48 items-end gap-2">
                {#each days as day (day.label)}
                    <div class="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span class="text-[10px] text-muted-foreground tabular-nums">{formatRupiahShort(day.amount).replace('Rp ', '')}</span>
                        <div class="w-full rounded-t-lg bg-primary" style="height: {(day.amount / maxDay) * 80}%"></div>
                        <span class="text-xs text-muted-foreground">{day.label}</span>
                    </div>
                {/each}
            </div>
        </CardContent>
    </Card>

    <Card>
        <CardHeader>
            <CardTitle>Paid volume by method</CardTitle>
            <CardDescription>QRIS 0,7% MDR · Virtual account Rp 4.000 flat · E-wallet 1,5% · Card 2,9% + Rp 2.000</CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
            {#each methods as m (m)}
                <div class="space-y-1">
                    <div class="flex justify-between text-xs">
                        <span>{METHOD_LABELS[m]}</span><span class="tabular-nums">{formatRupiah(summary.byMethod[m])}</span>
                    </div>
                    <div class="h-2.5 overflow-hidden rounded-full bg-muted">
                        <div class="h-full rounded-full bg-primary" style="width: {(summary.byMethod[m] / maxMethod) * 100}%"></div>
                    </div>
                </div>
            {/each}
        </CardContent>
    </Card>
</div>
