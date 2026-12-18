<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { receiptText } from '#lib/portfolio/pos.ts';
    import { pos, STORE } from '#lib/portfolio/pos-store.svelte.ts';
    import { PrinterIcon } from 'phosphor-svelte';
</script>

{#if pos.receipt}
    <Card>
        <CardHeader class="flex flex-row items-center justify-between">
            <CardTitle>Receipt {pos.receipt.number}</CardTitle>
            <div class="flex gap-2">
                <Button size="sm" onclick={() => window.print()}><PrinterIcon /> Print (58 mm)</Button>
                <Button size="sm" variant="ghost" onclick={() => (pos.receipt = null)}>Close</Button>
            </div>
        </CardHeader>
        <CardContent>
            <pre class="print-receipt mx-auto w-fit rounded-xl bg-white p-4 font-mono text-[11px] leading-tight text-black shadow-sm">{receiptText(
                    pos.receipt,
                    STORE,
                )}</pre>
        </CardContent>
    </Card>
{/if}
