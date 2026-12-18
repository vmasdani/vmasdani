<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { demoMerchants, demoQrPayload, METHOD_LABELS, secondsLeft, type Method, type Transaction } from '#lib/portfolio/payments.ts';
    import { payments } from '#lib/portfolio/payments-store.svelte.ts';
    import { qrSvg } from '#lib/qr-code.ts';
    import { cn } from '#lib/utils.ts';
    import { CheckCircleIcon, ClockIcon, QrCodeIcon, XCircleIcon } from 'phosphor-svelte';

    const methods = Object.keys(METHOD_LABELS) as Method[];
    let merchant = $state('m-kopi');
    let amount = $state(57_500);
    let method = $state<Method>('qris');
    let error = $state<string | null>(null);

    const merchantName = (id: string) => demoMerchants.find((m) => m.id === id)?.name ?? id;
    const tx = $derived(payments.data.transactions.find((t) => t.id === payments.checkoutId) ?? null);
    const remaining = $derived(tx ? secondsLeft(tx, payments.now) : 0);
    const qr = $derived(tx ? qrSvg({ text: demoQrPayload(tx), errorCorrection: 'M', margin: 2 }) : '');

    $effect(() => {
        if (tx?.status === 'pending' && remaining === 0) {
            payments.apply(tx.id, 'expire');
        }
    });

    function create() {
        try {
            payments.create(merchant, method, amount);
            error = null;
        } catch (err) {
            error = err instanceof Error ? err.message : String(err);
        }
    }

    const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const vaNumber = (t: Transaction) => `8808${t.ref.replace(/\D/g, '').padStart(12, '0')}`;
</script>

<div class="grid gap-6 lg:grid-cols-[1fr_24rem]">
    <Card class="h-fit">
        <CardHeader>
            <CardTitle>Create a payment</CardTitle>
            <CardDescription>What a merchant's server does through the gateway API, done here in your browser.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
            <div class="grid gap-1">
                <Label class="text-xs">Merchant</Label>
                <Select
                    bind:value={merchant}
                    items={demoMerchants.map((m) => ({ value: m.id, label: m.name }))}
                    class="w-full"
                    aria-label="Merchant"
                />
            </div>
            <div class="grid gap-1">
                <Label class="text-xs">Method</Label>
                <Select bind:value={method} items={methods.map((m) => ({ value: m, label: METHOD_LABELS[m] }))} class="w-full" aria-label="Method" />
            </div>
            <div class="grid gap-1">
                <Label class="text-xs" for="amount">Amount (Rp)</Label>
                <Input id="amount" type="number" min={1000} step={500} bind:value={() => amount, (v) => (amount = Number(v) || 0)} />
            </div>
            {#if error}<p class="text-xs text-destructive">{error}</p>{/if}
            <Button onclick={create}><QrCodeIcon /> Create payment</Button>
        </CardContent>
    </Card>

    <div class="mx-auto w-full max-w-sm overflow-hidden rounded-3xl border bg-card shadow-xl">
        {#if tx}
            <div class="bg-primary px-6 py-5 text-primary-foreground">
                <p class="text-xs opacity-80">Pay to</p>
                <p class="font-semibold">{merchantName(tx.merchantId)}</p>
                <p class="mt-2 text-3xl font-bold tabular-nums">{formatRupiah(tx.amount)}</p>
            </div>
            <div class="space-y-4 p-6 text-center">
                {#if tx.status === 'pending'}
                    {#if tx.method === 'qris'}
                        <p class="text-xs font-semibold tracking-widest text-muted-foreground">QRIS-STYLE · DEMO</p>
                        <div class="relative mx-auto w-56 rounded-2xl bg-white p-3">
                            <!-- qrSvg builds the SVG from a fixed module matrix, no user HTML. -->
                            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                            {@html qr}
                            <span class="pointer-events-none absolute inset-0 flex items-center justify-center">
                                <span class="-rotate-12 rounded-lg bg-destructive/90 px-2 py-0.5 text-sm font-black tracking-widest text-white">
                                    DEMO
                                </span>
                            </span>
                        </div>
                        <p class="text-xs text-muted-foreground">
                            This code holds plain demo text, not a payment payload. No banking app can pay it.
                        </p>
                    {:else if tx.method === 'va'}
                        <p class="text-xs text-muted-foreground">Virtual account number (demo)</p>
                        <p class="font-mono text-xl font-semibold tracking-wider">{vaNumber(tx)}</p>
                    {:else}
                        <p class="text-muted-foreground">Redirect to the {METHOD_LABELS[tx.method]} page (simulated).</p>
                    {/if}
                    <p class={cn('flex items-center justify-center gap-1 font-mono text-lg tabular-nums', remaining < 60 && 'text-destructive')}>
                        <ClockIcon class="size-4" />
                        {mmss(remaining)}
                    </p>
                    <div class="grid grid-cols-2 gap-2">
                        <Button onclick={() => payments.apply(tx.id, 'pay')}>Simulate paid</Button>
                        <Button variant="outline" onclick={() => payments.apply(tx.id, 'expire')}>Expire now</Button>
                    </div>
                {:else if tx.status === 'paid'}
                    <CheckCircleIcon class="mx-auto size-16 text-primary" weight="fill" />
                    <p class="text-lg font-semibold">Payment received</p>
                    <p class="text-xs text-muted-foreground">Fee {formatRupiah(tx.fee)} · settles D+1</p>
                {:else}
                    <XCircleIcon class="mx-auto size-16 text-muted-foreground" weight="fill" />
                    <p class="text-lg font-semibold capitalize">{tx.status}</p>
                {/if}
                <p class="font-mono text-[10px] text-muted-foreground">{tx.ref}</p>
            </div>
        {:else}
            <div class="flex h-96 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
                <QrCodeIcon class="size-10" />
                Create a payment to see the customer's checkout page.
            </div>
        {/if}
    </div>
</div>
