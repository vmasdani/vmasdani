<script lang="ts">
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { demoMerchants, summarize } from '#lib/portfolio/payments.ts';
    import { payments } from '#lib/portfolio/payments-store.svelte.ts';
    import { StorefrontIcon } from 'phosphor-svelte';

    const byMerchant = $derived(
        demoMerchants.map((m) => ({ ...m, ...summarize(payments.data.transactions.filter((tx) => tx.merchantId === m.id)) })),
    );
</script>

<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {#each byMerchant as m (m.id)}
        <Card>
            <CardContent class="space-y-1">
                <div class="mb-2 flex items-center gap-3">
                    <span class="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <StorefrontIcon class="size-5" />
                    </span>
                    <div>
                        <p class="font-semibold">{m.name}</p>
                        <p class="text-xs text-muted-foreground">{m.category} · {m.city} · <span class="font-mono">{m.id}</span></p>
                    </div>
                </div>
                <div class="flex justify-between">
                    <span class="text-muted-foreground">Paid volume</span><span class="tabular-nums">{formatRupiah(m.gross)}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-muted-foreground">Transactions</span><span class="tabular-nums">{m.paidCount} / {m.count}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-muted-foreground">Success rate</span><span class="tabular-nums">{Math.round(m.successRate * 100)}%</span>
                </div>
            </CardContent>
        </Card>
    {/each}
</div>
