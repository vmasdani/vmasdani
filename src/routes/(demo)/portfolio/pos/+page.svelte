<script lang="ts">
    import PosReceipt from '#lib/components/pos-receipt.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import {
        addToCart,
        cartLines,
        computeTotals,
        demoProducts,
        PPN_PERCENT,
        quickTenders,
        setQty,
        type Discount,
        type Tender,
    } from '#lib/portfolio/pos.ts';
    import { pos } from '#lib/portfolio/pos-store.svelte.ts';
    import { cn } from '#lib/utils.ts';
    import { MinusIcon, PlusIcon, QrCodeIcon, TrashIcon } from 'phosphor-svelte';

    let category = $state('All');
    let search = $state('');
    let discountType = $state<Discount['type']>('percent');
    let discountValue = $state(0);
    let tender = $state<Tender>('cash');
    let paid = $state(0);
    let openingCash = $state(200_000);

    const categories = ['All', ...new Set(demoProducts.map((p) => p.category))];
    const visible = $derived(
        demoProducts.filter((p) => (category === 'All' || p.category === category) && p.name.toLowerCase().includes(search.trim().toLowerCase())),
    );
    const lines = $derived(cartLines(pos.data.cart, demoProducts));
    const discount = $derived<Discount | null>(discountValue > 0 ? { type: discountType, value: discountValue } : null);
    const totals = $derived(computeTotals(lines, discount));
    const tenders = $derived(quickTenders(totals.total));

    function pay() {
        if (pos.pay(discount, tender, paid)) {
            paid = 0;
            discountValue = 0;
        }
    }
</script>

{#if !pos.data.shift}
    <Card class="max-w-lg">
        <CardHeader><CardTitle>Open a shift to start selling</CardTitle></CardHeader>
        <CardContent class="flex flex-wrap items-end gap-3">
            <div class="grid gap-1">
                <Label for="opening">Opening cash in drawer</Label>
                <Input id="opening" type="number" step={10_000} class="w-48" bind:value={() => openingCash, (v) => (openingCash = Number(v) || 0)} />
            </div>
            <Button onclick={() => pos.openShift(openingCash)}>Open shift</Button>
        </CardContent>
    </Card>
{:else}
    {#if pos.error}
        <div role="alert" class="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{pos.error}</div>
    {/if}

    <div class="grid gap-4 xl:grid-cols-[1fr_24rem]">
        <div class="min-w-0 space-y-3">
            <div class="flex flex-wrap gap-2">
                {#each categories as name (name)}
                    <Button size="sm" variant={category === name ? 'default' : 'outline'} onclick={() => (category = name)}>{name}</Button>
                {/each}
                <Input bind:value={search} placeholder="Search menu…" class="h-7 w-44" aria-label="Search menu" />
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
                {#each visible as product (product.id)}
                    {@const inCart = pos.data.cart.find((line) => line.productId === product.id)?.qty ?? 0}
                    <button
                        type="button"
                        onclick={() => (pos.data.cart = addToCart(pos.data.cart, product.id))}
                        class={cn(
                            'relative flex flex-col items-start gap-1 rounded-2xl border bg-card p-4 text-left transition-all hover:border-primary hover:shadow-md active:scale-[0.97]',
                            inCart > 0 && 'border-primary ring-1 ring-primary',
                        )}
                    >
                        <span class="text-3xl" aria-hidden="true">{product.emoji}</span>
                        <span class="text-sm leading-tight font-medium">{product.name}</span>
                        <span class="text-xs text-muted-foreground tabular-nums">{formatRupiah(product.price)}</span>
                        {#if inCart > 0}
                            <span
                                class="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                            >
                                {inCart}
                            </span>
                        {/if}
                    </button>
                {/each}
            </div>
        </div>

        <Card class="h-fit xl:sticky xl:top-20">
            <CardHeader><CardTitle>Order · {totals.items} items</CardTitle></CardHeader>
            <CardContent class="space-y-3">
                <div class="space-y-2">
                    {#each pos.data.cart as line (line.productId)}
                        {@const product = demoProducts.find((p) => p.id === line.productId)}
                        {#if product}
                            <div class="flex items-center gap-2">
                                <span class="flex-1 truncate">{product.name}</span>
                                <Button
                                    size="icon-xs"
                                    variant="outline"
                                    aria-label="Less"
                                    onclick={() => (pos.data.cart = setQty(pos.data.cart, line.productId, line.qty - 1))}
                                >
                                    <MinusIcon />
                                </Button>
                                <span class="w-6 text-center tabular-nums">{line.qty}</span>
                                <Button
                                    size="icon-xs"
                                    variant="outline"
                                    aria-label="More"
                                    onclick={() => (pos.data.cart = setQty(pos.data.cart, line.productId, line.qty + 1))}
                                >
                                    <PlusIcon />
                                </Button>
                                <span class="w-20 text-right text-xs tabular-nums">{formatRupiah(product.price * line.qty)}</span>
                            </div>
                        {/if}
                    {:else}
                        <p class="text-muted-foreground">Tap a menu item to add it.</p>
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

                <div class="space-y-1 border-t pt-2">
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
                        <p>Change: <strong class="tabular-nums">{formatRupiah(paid - totals.total)}</strong></p>
                    {/if}
                {:else}
                    <p class="text-xs text-muted-foreground">Customer scans the shop's static QR; the cashier confirms the payment notification.</p>
                {/if}

                <Button class="w-full" size="lg" disabled={pos.data.cart.length === 0 || (tender === 'cash' && paid < totals.total)} onclick={pay}>
                    Pay {formatRupiah(totals.total)}
                </Button>
                <Button class="w-full" variant="ghost" size="sm" disabled={pos.data.cart.length === 0} onclick={() => (pos.data.cart = [])}>
                    <TrashIcon /> Clear order
                </Button>
            </CardContent>
        </Card>
    </div>

    <PosReceipt />
{/if}
