<script lang="ts">
    import DemoShell from '#lib/components/demo-shell.svelte';
    import StatCard from '#lib/components/stat-card.svelte';
    import { Alert, AlertDescription } from '#lib/components/ui/alert/index.ts';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import {
        addToCart,
        cartLines,
        checkout,
        computeTotals,
        demoProducts,
        PPN_PERCENT,
        quickTenders,
        receiptText,
        setQty,
        shiftSummary,
        type CartLine,
        type Discount,
        type Sale,
        type Shift,
        type Tender,
    } from '#lib/portfolio/pos.ts';
    import { cn } from '#lib/utils.ts';
    import { MinusIcon, PlusIcon, PrinterIcon, QrCodeIcon, TrashIcon, WarningIcon, WifiHighIcon, WifiSlashIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    interface PosData {
        shift: Shift | null;
        closedShifts: Shift[];
        sales: Sale[];
        seq: number;
        cart: CartLine[];
    }

    const STORE = { name: 'KEDAI DEMO', address: 'Jl. Contoh No. 1, Jakarta' };
    const empty = (): PosData => ({ shift: null, closedShifts: [], sales: [], seq: 0, cart: [] });

    let pos = $state<PosData>(empty());

    persisted(
        'portfolio-pos',
        () => pos,
        (value) => (pos = value),
    );

    let online = $state(true);
    let category = $state('All');
    let search = $state('');
    let discountType = $state<Discount['type']>('percent');
    let discountValue = $state(0);
    let tender = $state<Tender>('cash');
    let paid = $state(0);
    let error = $state<string | null>(null);
    let receipt = $state<Sale | null>(null);
    let openingCash = $state(200_000);
    let countedCash = $state(0);

    onMount(() => {
        online = navigator.onLine;
        const update = () => (online = navigator.onLine);
        window.addEventListener('online', update);
        window.addEventListener('offline', update);

        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    });

    const categories = ['All', ...new Set(demoProducts.map((p) => p.category))];
    const visible = $derived(
        demoProducts.filter((p) => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(search.trim().toLowerCase())),
    );
    const lines = $derived(cartLines(pos.cart, demoProducts));
    const discount = $derived<Discount | null>(discountValue > 0 ? { type: discountType, value: discountValue } : null);
    const totals = $derived(computeTotals(lines, discount));
    const tenders = $derived(quickTenders(totals.total));
    const summary = $derived(pos.shift ? shiftSummary(pos.shift, pos.sales) : null);
    const recent = $derived(pos.sales.slice(0, 8));

    function pay() {
        if (!pos.shift) {
            error = 'Open a shift first.';

            return;
        }

        try {
            const sale = checkout({
                cart: pos.cart,
                products: demoProducts,
                discount,
                tender,
                paid,
                shift: pos.shift,
                seq: pos.seq + 1,
                at: new Date().toISOString(),
            });
            pos.sales = [sale, ...pos.sales];
            pos.seq += 1;
            pos.cart = [];
            paid = 0;
            discountValue = 0;
            error = null;
            receipt = sale;
        } catch (err) {
            error = err instanceof Error ? err.message : String(err);
        }
    }

    function openShift() {
        pos.shift = { id: crypto.randomUUID(), cashier: 'Demo cashier', openedAt: new Date().toISOString(), openingCash };
    }

    function closeShift() {
        if (!pos.shift) {
            return;
        }

        const closed = { ...pos.shift, closedAt: new Date().toISOString(), countedCash };
        pos.closedShifts = [closed, ...pos.closedShifts].slice(0, 10);
        pos.shift = null;
        countedCash = 0;
    }

    const lastClosed = $derived(pos.closedShifts[0] ? { shift: pos.closedShifts[0], summary: shiftSummary(pos.closedShifts[0], pos.sales) } : null);
</script>

<DemoShell slug="pos" onreset={() => ((pos = empty()), (receipt = null), (error = null))}>
    {#snippet actions()}
        <Badge variant={online ? 'outline' : 'destructive'} class="h-8 gap-1 px-2">
            {#if online}<WifiHighIcon /> Online{:else}<WifiSlashIcon /> Offline: still selling{/if}
        </Badge>
    {/snippet}

    {#if !pos.shift}
        <Card>
            <CardContent class="flex flex-wrap items-end gap-3">
                <div class="grid gap-1">
                    <Label for="opening">Opening cash in drawer</Label>
                    <Input
                        id="opening"
                        type="number"
                        step={10_000}
                        class="w-48"
                        bind:value={() => openingCash, (v) => (openingCash = Number(v) || 0)}
                    />
                </div>
                <Button onclick={openShift}>Open shift</Button>
                <p class="text-xs text-muted-foreground">Sales are recorded per shift so the drawer can be counted at close.</p>
            </CardContent>
        </Card>

        {#if lastClosed}
            <Card>
                <CardHeader><CardTitle>Last shift report</CardTitle></CardHeader>
                <CardContent class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <StatCard label="Transactions" value={String(lastClosed.summary.count)} />
                    <StatCard label="Gross sales" value={formatRupiah(lastClosed.summary.gross)} tone="primary" />
                    <StatCard
                        label="Expected cash"
                        value={formatRupiah(lastClosed.summary.expectedCash)}
                        hint={`QR ${formatRupiah(lastClosed.summary.qrSales)}`}
                    />
                    <StatCard
                        label="Cash variance"
                        value={formatRupiah(lastClosed.summary.variance ?? 0)}
                        tone={(lastClosed.summary.variance ?? 0) === 0 ? 'good' : 'bad'}
                        hint={`Counted ${formatRupiah(lastClosed.shift.countedCash ?? 0)}`}
                    />
                </CardContent>
            </Card>
        {/if}
    {:else}
        {#if error}
            <Alert variant="destructive">
                <WarningIcon />
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        {/if}

        <div class="grid gap-4 lg:grid-cols-[1fr_22rem]">
            <div class="min-w-0 space-y-3">
                <div class="flex flex-wrap gap-2">
                    {#each categories as name (name)}
                        <Button size="sm" variant={category === name ? 'default' : 'outline'} onclick={() => (category = name)}>{name}</Button>
                    {/each}
                    <Input bind:value={search} placeholder="Search menu…" class="h-7 w-40" aria-label="Search menu" />
                </div>
                <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                    {#each visible as product (product.id)}
                        {@const inCart = pos.cart.find((line) => line.productId === product.id)?.qty ?? 0}
                        <button
                            type="button"
                            onclick={() => (pos.cart = addToCart(pos.cart, product.id))}
                            class={cn(
                                'relative flex flex-col items-start gap-1 rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary active:scale-[0.98]',
                                inCart > 0 && 'border-primary',
                            )}
                        >
                            <span class="text-2xl" aria-hidden="true">{product.emoji}</span>
                            <span class="text-sm leading-tight font-medium">{product.name}</span>
                            <span class="text-xs text-muted-foreground tabular-nums">{formatRupiah(product.price)}</span>
                            {#if inCart > 0}
                                <span
                                    class="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                                >
                                    {inCart}
                                </span>
                            {/if}
                        </button>
                    {/each}
                </div>
            </div>

            <Card class="h-fit lg:sticky lg:top-20">
                <CardHeader><CardTitle>Order · {totals.items} items</CardTitle></CardHeader>
                <CardContent class="space-y-3">
                    <div class="space-y-2">
                        {#each pos.cart as line (line.productId)}
                            {@const product = demoProducts.find((p) => p.id === line.productId)}
                            {#if product}
                                <div class="flex items-center gap-2 text-sm">
                                    <span class="flex-1 truncate">{product.name}</span>
                                    <Button
                                        size="icon-xs"
                                        variant="outline"
                                        aria-label="Less"
                                        onclick={() => (pos.cart = setQty(pos.cart, line.productId, line.qty - 1))}
                                    >
                                        <MinusIcon />
                                    </Button>
                                    <span class="w-6 text-center tabular-nums">{line.qty}</span>
                                    <Button
                                        size="icon-xs"
                                        variant="outline"
                                        aria-label="More"
                                        onclick={() => (pos.cart = setQty(pos.cart, line.productId, line.qty + 1))}
                                    >
                                        <PlusIcon />
                                    </Button>
                                    <span class="w-20 text-right text-xs tabular-nums">{formatRupiah(product.price * line.qty)}</span>
                                </div>
                            {/if}
                        {:else}
                            <p class="text-sm text-muted-foreground">Tap a menu item to add it.</p>
                        {/each}
                    </div>

                    <div class="flex gap-2">
                        <Select
                            bind:value={discountType}
                            items={[
                                { value: 'percent', label: 'Disc %' },
                                { value: 'amount', label: 'Disc Rp' },
                            ]}
                            class="w-28"
                            aria-label="Discount type"
                        />
                        <Input
                            type="number"
                            min={0}
                            bind:value={() => discountValue, (v) => (discountValue = Math.max(0, Number(v) || 0))}
                            aria-label="Discount"
                        />
                    </div>

                    <div class="space-y-1 border-t pt-2 text-sm">
                        <div class="flex justify-between">
                            <span class="text-muted-foreground">Subtotal</span><span class="tabular-nums">{formatRupiah(totals.subtotal)}</span>
                        </div>
                        {#if totals.discount > 0}
                            <div class="flex justify-between">
                                <span class="text-muted-foreground">Discount</span><span class="tabular-nums">-{formatRupiah(totals.discount)}</span>
                            </div>
                        {/if}
                        <div class="flex justify-between">
                            <span class="text-muted-foreground">PPN {PPN_PERCENT}%</span><span class="tabular-nums">{formatRupiah(totals.tax)}</span>
                        </div>
                        <div class="flex justify-between text-lg font-semibold">
                            <span>Total</span><span class="text-primary tabular-nums">{formatRupiah(totals.total)}</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <Button variant={tender === 'cash' ? 'default' : 'outline'} onclick={() => (tender = 'cash')}>Cash</Button>
                        <Button variant={tender === 'qr' ? 'default' : 'outline'} onclick={() => (tender = 'qr')}><QrCodeIcon /> QR</Button>
                    </div>

                    {#if tender === 'cash'}
                        <div class="flex flex-wrap gap-1">
                            {#each tenders as amount (amount)}
                                <Button size="xs" variant={paid === amount ? 'default' : 'secondary'} onclick={() => (paid = amount)}>
                                    {amount === totals.total ? 'Exact' : formatRupiah(amount)}
                                </Button>
                            {/each}
                        </div>
                        <Input type="number" min={0} step={1000} bind:value={() => paid, (v) => (paid = Number(v) || 0)} aria-label="Cash received" />
                        {#if paid >= totals.total && totals.total > 0}
                            <p class="text-sm">Change: <strong class="tabular-nums">{formatRupiah(paid - totals.total)}</strong></p>
                        {/if}
                    {:else}
                        <p class="text-xs text-muted-foreground">
                            Customer scans the shop's static QR; the cashier confirms the payment notification.
                        </p>
                    {/if}

                    <Button class="w-full" size="lg" disabled={pos.cart.length === 0 || (tender === 'cash' && paid < totals.total)} onclick={pay}>
                        Pay {formatRupiah(totals.total)}
                    </Button>
                    <Button class="w-full" variant="ghost" size="sm" disabled={pos.cart.length === 0} onclick={() => (pos.cart = [])}>
                        <TrashIcon /> Clear order
                    </Button>
                </CardContent>
            </Card>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
            <Card>
                <CardHeader><CardTitle>Shift</CardTitle></CardHeader>
                <CardContent class="space-y-3">
                    {#if summary}
                        <div class="grid grid-cols-2 gap-2">
                            <StatCard label="Transactions" value={String(summary.count)} />
                            <StatCard label="Gross" value={formatRupiah(summary.gross)} tone="primary" />
                            <StatCard label="Cash sales" value={formatRupiah(summary.cashSales)} />
                            <StatCard label="Expected in drawer" value={formatRupiah(summary.expectedCash)} />
                        </div>
                    {/if}
                    <div class="flex flex-wrap items-end gap-2">
                        <div class="grid gap-1">
                            <Label for="counted">Counted cash</Label>
                            <Input
                                id="counted"
                                type="number"
                                step={1000}
                                class="w-44"
                                bind:value={() => countedCash, (v) => (countedCash = Number(v) || 0)}
                            />
                        </div>
                        <Button variant="outline" onclick={closeShift}>Close shift</Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle>Recent sales</CardTitle></CardHeader>
                <CardContent class="space-y-1">
                    {#each recent as sale (sale.id)}
                        <button
                            type="button"
                            class="flex w-full justify-between gap-2 rounded px-1 py-0.5 text-left text-sm hover:bg-muted"
                            onclick={() => (receipt = sale)}
                        >
                            <span class="font-mono text-xs">{sale.number}</span>
                            <span class="text-xs text-muted-foreground">{sale.tender.toUpperCase()} · {sale.totals.items} items</span>
                            <span class="tabular-nums">{formatRupiah(sale.totals.total)}</span>
                        </button>
                    {:else}
                        <p class="text-sm text-muted-foreground">No sales yet.</p>
                    {/each}
                </CardContent>
            </Card>
        </div>
    {/if}

    {#if receipt}
        <Card>
            <CardHeader class="flex flex-row items-center justify-between">
                <CardTitle>Receipt {receipt.number}</CardTitle>
                <div class="flex gap-2">
                    <Button size="sm" onclick={() => window.print()}><PrinterIcon /> Print (58 mm)</Button>
                    <Button size="sm" variant="ghost" onclick={() => (receipt = null)}>Close</Button>
                </div>
            </CardHeader>
            <CardContent>
                <pre
                    class="print-receipt mx-auto w-fit rounded-md bg-white p-4 font-mono text-[11px] leading-tight text-black shadow-sm">{receiptText(
                        receipt,
                        STORE,
                    )}</pre>
            </CardContent>
        </Card>
    {/if}
</DemoShell>
