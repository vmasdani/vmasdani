<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import {
        createPo,
        decidePo,
        nextApprover,
        poTotal,
        receivePo,
        requiredApprovals,
        submitPo,
        type PoLine,
        type PoStatus,
    } from '#lib/portfolio/erp.ts';
    import { erp } from '#lib/portfolio/erp-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { CheckIcon, PackageIcon, PlusIcon, TrashIcon, XIcon } from 'phosphor-svelte';

    const now = () => new Date().toISOString();
    const itemName = (sku: string) => erp.data.items.find((item) => item.sku === sku)?.name ?? sku;
    const unit = (sku: string) => erp.data.items.find((item) => item.sku === sku)?.unit ?? '';
    const statusVariant: Record<PoStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        draft: 'outline',
        submitted: 'secondary',
        approved: 'default',
        rejected: 'destructive',
        received: 'secondary',
    };

    const rawItems = $derived(
        erp.data.items.filter((item) => item.kind === 'raw').map((item) => ({ value: item.sku, label: `${item.sku} · ${item.name}` })),
    );
    let supplier = $state('');
    let draftLines = $state<PoLine[]>([{ sku: 'RM-PLATE', qty: 20, price: 650_000 }]);
    const draftTotal = $derived(poTotal({ lines: draftLines }));

    function createOrder() {
        if (erp.run((state) => createPo(state, supplier, $state.snapshot(draftLines), now()))) {
            supplier = '';
            draftLines = [{ sku: 'RM-PLATE', qty: 20, price: 650_000 }];
        }
    }
</script>

<Card>
    <CardHeader>
        <CardTitle>New purchase order</CardTitle>
        <CardDescription>Total {formatRupiah(draftTotal)} · needs {requiredApprovals(draftTotal).join(' → ')}</CardDescription>
    </CardHeader>
    <CardContent class="space-y-3">
        <div class="grid gap-2 sm:max-w-sm">
            <Label for="po-supplier">Supplier</Label>
            <Input id="po-supplier" bind:value={supplier} placeholder="e.g. CV Supplier Demo" />
        </div>
        {#each draftLines as line, index (index)}
            <div class="grid items-end gap-2 sm:grid-cols-[1fr_7rem_9rem_auto]">
                <div class="grid gap-1">
                    <Label class="text-xs">Item</Label>
                    <Select bind:value={line.sku} items={rawItems} class="w-full" aria-label="Item" />
                </div>
                <div class="grid gap-1">
                    <Label class="text-xs">Qty</Label>
                    <Input type="number" min={1} bind:value={() => line.qty, (v) => (line.qty = Number(v))} />
                </div>
                <div class="grid gap-1">
                    <Label class="text-xs">Price / unit</Label>
                    <Input type="number" min={0} step={500} bind:value={() => line.price, (v) => (line.price = Number(v))} />
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remove line"
                    onclick={() => draftLines.splice(index, 1)}
                    disabled={draftLines.length === 1}
                >
                    <TrashIcon />
                </Button>
            </div>
        {/each}
        <div class="flex flex-wrap gap-2">
            <Button variant="outline" onclick={() => draftLines.push({ sku: 'RM-CABLE', qty: 5, price: 900_000 })}><PlusIcon /> Add line</Button>
            <Button onclick={createOrder}><PackageIcon /> Create draft PO</Button>
        </div>
    </CardContent>
</Card>

<div class="grid gap-3 xl:grid-cols-2">
    {#each erp.data.orders as po (po.id)}
        {@const approver = nextApprover(po)}
        <Card size="sm">
            <CardContent class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                        <span class="font-mono font-semibold">{po.id}</span>
                        <Badge variant={statusVariant[po.status]}>{po.status}</Badge>
                        <span class="text-muted-foreground">{po.supplier}</span>
                    </div>
                    <span class="font-semibold tabular-nums">{formatRupiah(poTotal(po))}</span>
                </div>
                <ul class="space-y-0.5 text-xs text-muted-foreground">
                    {#each po.lines as line (line.sku)}
                        <li>{line.qty} {unit(line.sku)} × {itemName(line.sku)} @ {formatRupiah(line.price)}</li>
                    {/each}
                </ul>
                <div class="flex flex-wrap items-center gap-1.5">
                    {#each requiredApprovals(poTotal(po)) as role (role)}
                        {@const decision = po.approvals.find((a) => a.role === role)}
                        <Badge variant={decision?.decision === 'approved' ? 'default' : decision ? 'destructive' : 'outline'}>
                            {#if decision?.decision === 'approved'}<CheckIcon />{:else if decision}<XIcon />{/if}
                            {role}
                        </Badge>
                    {/each}
                </div>
                <div class="flex flex-wrap gap-2">
                    {#if po.status === 'draft'}
                        <Button size="sm" onclick={() => erp.run((s) => submitPo(s, po.id))}>Submit for approval</Button>
                    {/if}
                    {#if approver}
                        <Button size="sm" onclick={() => erp.run((s) => decidePo(s, po.id, 'approved', now()))}>
                            <CheckIcon /> Approve as {approver}
                        </Button>
                        <Button size="sm" variant="outline" onclick={() => erp.run((s) => decidePo(s, po.id, 'rejected', now()))}>
                            <XIcon /> Reject
                        </Button>
                    {/if}
                    {#if po.status === 'approved'}
                        <Button size="sm" onclick={() => erp.run((s) => receivePo(s, po.id, now()))}><PackageIcon /> Receive goods</Button>
                    {/if}
                </div>
            </CardContent>
        </Card>
    {/each}
</div>
