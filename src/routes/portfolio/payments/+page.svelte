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
    import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.ts';
    import { formatRupiah, formatRupiahShort } from '#lib/portfolio/money.ts';
    import {
        canTransition,
        createTransaction,
        demoMerchants,
        demoQrPayload,
        filterTransactions,
        METHOD_LABELS,
        secondsLeft,
        seedTransactions,
        settlementBatches,
        summarize,
        transition,
        type Method,
        type Transaction,
        type TxEvent,
        type TxStatus,
    } from '#lib/portfolio/payments.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { qrSvg } from '#lib/qr-code.ts';
    import { cn } from '#lib/utils.ts';
    import { CheckCircleIcon, ClockIcon, QrCodeIcon, XCircleIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    interface PgData {
        transactions: Transaction[];
        seq: number;
    }

    const fresh = (): PgData => {
        const transactions = seedTransactions(new Date());

        return { transactions, seq: transactions.length };
    };

    let pg = $state<PgData>(fresh());

    persisted(
        'portfolio-payments',
        () => pg,
        (value) => (pg = value),
    );

    let now = $state(new Date());
    let tab = $state('dashboard');
    let status = $state<TxStatus | 'all'>('all');
    let method = $state<Method | 'all'>('all');
    let merchantId = $state('all');
    let query = $state('');
    let page = $state(0);
    let callbacks = $state<string[]>([]);
    const PAGE = 15;

    onMount(() => {
        const timer = setInterval(() => (now = new Date()), 1000);

        return () => clearInterval(timer);
    });

    const merchantName = (id: string) => demoMerchants.find((m) => m.id === id)?.name ?? id;
    const merchantItems = [{ value: 'all', label: 'All merchants' }, ...demoMerchants.map((m) => ({ value: m.id, label: m.name }))];
    const statusItems: { value: TxStatus | 'all'; label: string }[] = [
        { value: 'all', label: 'All statuses' },
        { value: 'paid', label: 'Paid' },
        { value: 'pending', label: 'Pending' },
        { value: 'expired', label: 'Expired' },
        { value: 'failed', label: 'Failed' },
        { value: 'refunded', label: 'Refunded' },
    ];
    const methods = Object.keys(METHOD_LABELS) as Method[];
    const methodItems: { value: Method | 'all'; label: string }[] = [
        { value: 'all', label: 'All methods' },
        ...methods.map((m) => ({ value: m, label: METHOD_LABELS[m] })),
    ];
    const statusVariant: Record<TxStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        paid: 'default',
        pending: 'secondary',
        expired: 'outline',
        failed: 'destructive',
        refunded: 'outline',
    };

    const summary = $derived(summarize(pg.transactions));
    const filtered = $derived(filterTransactions(pg.transactions, { status, method, merchantId, query }));
    const pages = $derived(Math.max(1, Math.ceil(filtered.length / PAGE)));
    const shown = $derived(filtered.slice(page * PAGE, page * PAGE + PAGE));
    const batches = $derived(settlementBatches(pg.transactions, now));
    const maxMethod = $derived(Math.max(1, ...Object.values(summary.byMethod)));
    const byMerchant = $derived(
        demoMerchants.map((m) => {
            const own = summarize(pg.transactions.filter((tx) => tx.merchantId === m.id));

            return { ...m, ...own };
        }),
    );

    $effect(() => {
        void status;
        void method;
        void merchantId;
        void query;
        page = 0;
    });

    function apply(id: string, event: TxEvent) {
        const at = new Date().toISOString();
        pg.transactions = pg.transactions.map((tx) => {
            if (tx.id !== id || !canTransition(tx.status, event)) {
                return tx;
            }

            const next = transition(tx, event, at);
            const body = {
                event: `payment.${next.status}`,
                ref: next.ref,
                merchant_id: next.merchantId,
                method: next.method,
                amount: next.amount,
                fee: next.fee,
                status: next.status,
                at,
            };
            callbacks = [`POST https://merchant.example/callback\n${JSON.stringify(body, null, 2)}`, ...callbacks].slice(0, 5);

            return next;
        });
    }

    // Checkout
    let checkoutMerchant = $state('m-kopi');
    let checkoutAmount = $state(57_500);
    let checkoutMethod = $state<Method>('qris');
    let checkoutId = $state<string | null>(null);
    const checkoutTx = $derived(pg.transactions.find((tx) => tx.id === checkoutId) ?? null);
    const remaining = $derived(checkoutTx ? secondsLeft(checkoutTx, now) : 0);
    const qr = $derived(checkoutTx ? qrSvg({ text: demoQrPayload(checkoutTx), errorCorrection: 'M', margin: 2 }) : '');

    $effect(() => {
        if (checkoutTx?.status === 'pending' && remaining === 0) {
            apply(checkoutTx.id, 'expire');
        }
    });

    function startCheckout() {
        try {
            const seq = pg.seq + 1;
            const tx = createTransaction(checkoutMerchant, checkoutMethod, Math.round(checkoutAmount), new Date(), seq);
            pg.transactions = [tx, ...pg.transactions];
            pg.seq = seq;
            checkoutId = tx.id;
        } catch (err) {
            alert(err instanceof Error ? err.message : String(err));
        }
    }

    const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const vaNumber = (tx: Transaction) => `8808${tx.ref.replace(/\D/g, '').padStart(12, '0')}`;
</script>

<DemoShell slug="payments" onreset={() => ((pg = fresh()), (checkoutId = null), (callbacks = []))}>
    <Tabs bind:value={tab}>
        <TabsList class="w-full flex-wrap sm:w-fit">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
            <TabsTrigger value="settlement">Settlement</TabsTrigger>
            <TabsTrigger value="merchants">Merchants</TabsTrigger>
            <TabsTrigger value="checkout">QR checkout</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" class="space-y-4">
            <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                    label="Paid volume (7 days)"
                    value={formatRupiahShort(summary.gross)}
                    tone="primary"
                    hint={`${summary.paidCount} paid of ${summary.count}`}
                />
                <StatCard label="Fee revenue" value={formatRupiah(summary.fees)} />
                <StatCard label="Net to merchants" value={formatRupiahShort(summary.net)} />
                <StatCard
                    label="Success rate"
                    value={`${Math.round(summary.successRate * 100)}%`}
                    tone={summary.successRate > 0.75 ? 'good' : 'bad'}
                    hint="Pending excluded"
                />
            </div>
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
                                <div class="h-full bg-primary" style="width: {(summary.byMethod[m] / maxMethod) * 100}%"></div>
                            </div>
                        </div>
                    {/each}
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="transactions" class="space-y-3">
            <div class="flex flex-wrap gap-2">
                <Input bind:value={query} placeholder="Search ref or amount" class="w-48" aria-label="Search" />
                <Select bind:value={status} items={statusItems} class="w-36" aria-label="Status" />
                <Select bind:value={method} items={methodItems} class="w-40" aria-label="Method" />
                <Select bind:value={merchantId} items={merchantItems} class="w-52" aria-label="Merchant" />
            </div>
            <Card>
                <CardContent class="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Ref</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead>Merchant</TableHead>
                                <TableHead>Method</TableHead>
                                <TableHead class="text-right">Amount</TableHead>
                                <TableHead class="text-right">Fee</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {#each shown as tx (tx.id)}
                                <TableRow>
                                    <TableCell class="font-mono text-xs">{tx.ref}</TableCell>
                                    <TableCell class="text-xs text-muted-foreground">
                                        {new Date(tx.createdAt).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' })}
                                    </TableCell>
                                    <TableCell class="max-w-40 truncate">{merchantName(tx.merchantId)}</TableCell>
                                    <TableCell>{METHOD_LABELS[tx.method]}</TableCell>
                                    <TableCell class="text-right tabular-nums">{formatRupiah(tx.amount)}</TableCell>
                                    <TableCell class="text-right text-xs text-muted-foreground tabular-nums">{formatRupiah(tx.fee)}</TableCell>
                                    <TableCell><Badge variant={statusVariant[tx.status]}>{tx.status}</Badge></TableCell>
                                    <TableCell class="text-right">
                                        {#if tx.status === 'pending'}
                                            <Button size="xs" variant="outline" onclick={() => apply(tx.id, 'pay')}>Mark paid</Button>
                                        {:else if tx.status === 'paid'}
                                            <Button size="xs" variant="ghost" onclick={() => apply(tx.id, 'refund')}>Refund</Button>
                                        {/if}
                                    </TableCell>
                                </TableRow>
                            {:else}
                                <TableRow>
                                    <TableCell colspan={8} class="text-center text-muted-foreground">No transactions match.</TableCell>
                                </TableRow>
                            {/each}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            <div class="flex items-center justify-between text-xs text-muted-foreground">
                <span>{filtered.length} transactions</span>
                <div class="flex items-center gap-2">
                    <Button size="xs" variant="outline" disabled={page === 0} onclick={() => (page -= 1)}>Prev</Button>
                    <span>Page {page + 1} / {pages}</span>
                    <Button size="xs" variant="outline" disabled={page >= pages - 1} onclick={() => (page += 1)}>Next</Button>
                </div>
            </div>
            {#if callbacks.length > 0}
                <Card>
                    <CardHeader><CardTitle>Merchant callbacks (simulated)</CardTitle></CardHeader>
                    <CardContent>
                        <pre class="max-h-56 overflow-auto rounded-md bg-muted/50 p-3 font-mono text-[11px]">{callbacks.join('\n\n')}</pre>
                    </CardContent>
                </Card>
            {/if}
        </TabsContent>

        <TabsContent value="settlement">
            <Card>
                <CardHeader>
                    <CardTitle>Settlement batches</CardTitle>
                    <CardDescription>Paid transactions settle to each merchant at D+1, net of fees.</CardDescription>
                </CardHeader>
                <CardContent class="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Merchant</TableHead>
                                <TableHead class="text-right">Txns</TableHead>
                                <TableHead class="text-right">Gross</TableHead>
                                <TableHead class="text-right">Fees</TableHead>
                                <TableHead class="text-right">Net payout</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {#each batches as batch (`${batch.merchantId}|${batch.date}`)}
                                <TableRow>
                                    <TableCell class="font-mono text-xs">{batch.date}</TableCell>
                                    <TableCell>{merchantName(batch.merchantId)}</TableCell>
                                    <TableCell class="text-right tabular-nums">{batch.count}</TableCell>
                                    <TableCell class="text-right tabular-nums">{formatRupiah(batch.gross)}</TableCell>
                                    <TableCell class="text-right tabular-nums text-muted-foreground">-{formatRupiah(batch.fees)}</TableCell>
                                    <TableCell class="text-right font-medium tabular-nums">{formatRupiah(batch.net)}</TableCell>
                                    <TableCell>
                                        <Badge variant={batch.status === 'settled' ? 'default' : 'secondary'}>{batch.status}</Badge>
                                    </TableCell>
                                </TableRow>
                            {/each}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="merchants">
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {#each byMerchant as m (m.id)}
                    <Card size="sm">
                        <CardContent class="space-y-1">
                            <p class="font-medium">{m.name}</p>
                            <p class="text-xs text-muted-foreground">{m.category} · {m.city} · <span class="font-mono">{m.id}</span></p>
                            <div class="flex justify-between pt-2 text-sm">
                                <span class="text-muted-foreground">Paid volume</span><span class="tabular-nums">{formatRupiah(m.gross)}</span>
                            </div>
                            <div class="flex justify-between text-sm">
                                <span class="text-muted-foreground">Transactions</span><span class="tabular-nums">{m.paidCount} / {m.count}</span>
                            </div>
                            <div class="flex justify-between text-sm">
                                <span class="text-muted-foreground">Success rate</span><span class="tabular-nums">
                                    {Math.round(m.successRate * 100)}%
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                {/each}
            </div>
        </TabsContent>

        <TabsContent value="checkout">
            <div class="grid gap-4 lg:grid-cols-[1fr_22rem]">
                <Card class="h-fit">
                    <CardHeader>
                        <CardTitle>Create a payment</CardTitle>
                        <CardDescription>What a merchant's server does through the API, done here in your browser.</CardDescription>
                    </CardHeader>
                    <CardContent class="space-y-3">
                        <div class="grid gap-1">
                            <Label class="text-xs">Merchant</Label>
                            <Select
                                bind:value={checkoutMerchant}
                                items={demoMerchants.map((m) => ({ value: m.id, label: m.name }))}
                                class="w-full"
                                aria-label="Merchant"
                            />
                        </div>
                        <div class="grid gap-1">
                            <Label class="text-xs">Method</Label>
                            <Select
                                bind:value={checkoutMethod}
                                items={methods.map((m) => ({ value: m, label: METHOD_LABELS[m] }))}
                                class="w-full"
                                aria-label="Method"
                            />
                        </div>
                        <div class="grid gap-1">
                            <Label class="text-xs" for="amount">Amount (Rp)</Label>
                            <Input
                                id="amount"
                                type="number"
                                min={1000}
                                step={500}
                                bind:value={() => checkoutAmount, (v) => (checkoutAmount = Number(v) || 0)}
                            />
                        </div>
                        <Button onclick={startCheckout}><QrCodeIcon /> Create payment</Button>
                    </CardContent>
                </Card>

                <div class="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border bg-card shadow-lg">
                    {#if checkoutTx}
                        <div class="bg-primary px-5 py-4 text-primary-foreground">
                            <p class="text-xs opacity-80">Pay to</p>
                            <p class="font-semibold">{merchantName(checkoutTx.merchantId)}</p>
                            <p class="mt-2 text-2xl font-bold tabular-nums">{formatRupiah(checkoutTx.amount)}</p>
                        </div>
                        <div class="space-y-4 p-5 text-center">
                            {#if checkoutTx.status === 'pending'}
                                {#if checkoutTx.method === 'qris'}
                                    <p class="text-xs font-semibold tracking-widest text-muted-foreground">QRIS-STYLE · DEMO</p>
                                    <div class="relative mx-auto w-56 rounded-lg bg-white p-2">
                                        <!-- qrSvg builds the SVG from a fixed module matrix, no user HTML. -->
                                        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                                        {@html qr}
                                        <span class="pointer-events-none absolute inset-0 flex items-center justify-center">
                                            <span
                                                class="-rotate-12 rounded bg-destructive/90 px-2 py-0.5 text-sm font-black tracking-widest text-white"
                                            >
                                                DEMO
                                            </span>
                                        </span>
                                    </div>
                                    <p class="text-xs text-muted-foreground">
                                        This code holds a plain demo text, not a payment payload. No banking app can pay it.
                                    </p>
                                {:else if checkoutTx.method === 'va'}
                                    <p class="text-xs text-muted-foreground">Virtual account number (demo)</p>
                                    <p class="font-mono text-xl font-semibold tracking-wider">{vaNumber(checkoutTx)}</p>
                                {:else}
                                    <p class="text-sm text-muted-foreground">Redirect to the {METHOD_LABELS[checkoutTx.method]} page (simulated).</p>
                                {/if}
                                <p
                                    class={cn(
                                        'flex items-center justify-center gap-1 font-mono text-lg tabular-nums',
                                        remaining < 60 && 'text-destructive',
                                    )}
                                >
                                    <ClockIcon class="size-4" />
                                    {mmss(remaining)}
                                </p>
                                <div class="grid grid-cols-2 gap-2">
                                    <Button onclick={() => apply(checkoutTx.id, 'pay')}>Simulate paid</Button>
                                    <Button variant="outline" onclick={() => apply(checkoutTx.id, 'expire')}>Expire now</Button>
                                </div>
                            {:else if checkoutTx.status === 'paid'}
                                <CheckCircleIcon class="mx-auto size-16 text-primary" weight="fill" />
                                <p class="text-lg font-semibold">Payment received</p>
                                <p class="text-xs text-muted-foreground">Ref {checkoutTx.ref} · fee {formatRupiah(checkoutTx.fee)} · settles D+1</p>
                            {:else}
                                <XCircleIcon class="mx-auto size-16 text-muted-foreground" weight="fill" />
                                <p class="text-lg font-semibold capitalize">{checkoutTx.status}</p>
                                <p class="text-xs text-muted-foreground">Ref {checkoutTx.ref}</p>
                            {/if}
                            <p class="font-mono text-[10px] text-muted-foreground">{checkoutTx.ref}</p>
                        </div>
                    {:else}
                        <div class="flex h-80 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
                            <QrCodeIcon class="size-10" />
                            Create a payment to see the customer's checkout page.
                        </div>
                    {/if}
                </div>
            </div>
        </TabsContent>
    </Tabs>
</DemoShell>
