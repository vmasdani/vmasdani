<script lang="ts">
    import DemoShell from '#lib/components/demo-shell.svelte';
    import StatCard from '#lib/components/stat-card.svelte';
    import { Alert, AlertDescription } from '#lib/components/ui/alert/index.ts';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.ts';
    import {
        belowReorder,
        createPo,
        decidePo,
        explodeBom,
        inventoryValue,
        nextApprover,
        poTotal,
        produce,
        receivePo,
        requiredApprovals,
        rolledCost,
        seedErp,
        shortages,
        stockLevels,
        submitPo,
        type ErpState,
        type PoLine,
        type PoStatus,
    } from '#lib/portfolio/erp.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { CheckIcon, PackageIcon, PlusIcon, TrashIcon, WarningIcon, XIcon } from 'phosphor-svelte';

    let erp = $state<ErpState>(seedErp());
    let error = $state<string | null>(null);
    let tab = $state('overview');

    persisted(
        'portfolio-erp',
        () => erp,
        (value) => (erp = value),
    );

    const now = () => new Date().toISOString();
    const levels = $derived(stockLevels(erp.moves));
    const low = $derived(belowReorder(erp.items, levels));
    const itemName = (sku: string) => erp.items.find((item) => item.sku === sku)?.name ?? sku;
    const unit = (sku: string) => erp.items.find((item) => item.sku === sku)?.unit ?? '';
    const pending = $derived(erp.orders.filter((po) => po.status === 'submitted'));
    const openValue = $derived(
        erp.orders.filter((po) => po.status === 'approved' || po.status === 'submitted').reduce((n, po) => n + poTotal(po), 0),
    );

    function run(action: () => ErpState) {
        try {
            erp = action();
            error = null;
        } catch (err) {
            error = err instanceof Error ? err.message : String(err);
        }
    }

    const statusVariant: Record<PoStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
        draft: 'outline',
        submitted: 'secondary',
        approved: 'default',
        rejected: 'destructive',
        received: 'secondary',
    };

    // New purchase order form
    const rawItems = $derived(
        erp.items.filter((item) => item.kind === 'raw').map((item) => ({ value: item.sku, label: `${item.sku} · ${item.name}` })),
    );
    let supplier = $state('');
    let draftLines = $state<PoLine[]>([{ sku: 'RM-PLY', qty: 10, price: 320_000 }]);
    const draftTotal = $derived(poTotal({ lines: draftLines }));

    function addDraftLine() {
        draftLines.push({ sku: 'RM-BOLT', qty: 100, price: 2_500 });
    }

    function createOrder() {
        run(() => createPo(erp, supplier, $state.snapshot(draftLines), now()));

        if (!error) {
            supplier = '';
            draftLines = [{ sku: 'RM-PLY', qty: 10, price: 320_000 }];
        }
    }

    // Production
    const buildable = $derived(Object.keys(erp.boms).map((sku) => ({ value: sku, label: `${sku} · ${itemName(sku)}` })));
    let product = $state('FG-DESK');
    let qty = $state(1);
    const missing = $derived(shortages(erp, product, qty));
    const raw = $derived(qty > 0 ? Object.entries(explodeBom(erp.boms, product, qty)) : []);
</script>

<DemoShell slug="erp" onreset={() => ((erp = seedErp()), (error = null))}>
    {#if error}
        <Alert variant="destructive">
            <WarningIcon />
            <AlertDescription>{error}</AlertDescription>
        </Alert>
    {/if}

    <Tabs bind:value={tab}>
        <TabsList class="w-full flex-wrap sm:w-fit">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="purchasing">Purchasing {pending.length > 0 ? `(${pending.length})` : ''}</TabsTrigger>
            <TabsTrigger value="production">Production</TabsTrigger>
            <TabsTrigger value="ledger">Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" class="space-y-4">
            <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label="Inventory value" value={formatRupiah(inventoryValue(erp.items, levels))} tone="primary" />
                <StatCard label="Items at reorder point" value={String(low.length)} tone={low.length > 0 ? 'bad' : 'good'} />
                <StatCard label="POs awaiting approval" value={String(pending.length)} />
                <StatCard label="Open PO value" value={formatRupiah(openValue)} />
            </div>

            <div class="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Reorder alerts</CardTitle>
                        <CardDescription>On hand at or below the reorder point.</CardDescription>
                    </CardHeader>
                    <CardContent class="space-y-2">
                        {#each low as item (item.sku)}
                            <div class="flex items-center justify-between gap-2 text-sm">
                                <span>{item.name}</span>
                                <Badge variant="destructive">{levels[item.sku] ?? 0} / {item.reorderPoint} {item.unit}</Badge>
                            </div>
                        {:else}
                            <p class="text-sm text-muted-foreground">All stock above reorder points.</p>
                        {/each}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Approval chain</CardTitle>
                        <CardDescription>Bigger purchase orders climb further.</CardDescription>
                    </CardHeader>
                    <CardContent class="space-y-2 text-sm">
                        <p>Up to {formatRupiah(5_000_000)}: <strong>Supervisor</strong></p>
                        <p>Up to {formatRupiah(25_000_000)}: <strong>Supervisor → Finance</strong></p>
                        <p>Above: <strong>Supervisor → Finance → Director</strong></p>
                        <p class="text-xs text-muted-foreground">You play every role in this demo. Approve or reject in the Purchasing tab.</p>
                    </CardContent>
                </Card>
            </div>
        </TabsContent>

        <TabsContent value="inventory">
            <Card>
                <CardContent class="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>SKU</TableHead>
                                <TableHead>Item</TableHead>
                                <TableHead>Kind</TableHead>
                                <TableHead class="text-right">On hand</TableHead>
                                <TableHead class="text-right">Reorder at</TableHead>
                                <TableHead class="text-right">Unit cost</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {#each erp.items as item (item.sku)}
                                {@const onHand = levels[item.sku] ?? 0}
                                <TableRow>
                                    <TableCell class="font-mono text-xs">{item.sku}</TableCell>
                                    <TableCell>{item.name}</TableCell>
                                    <TableCell><Badge variant="outline">{item.kind}</Badge></TableCell>
                                    <TableCell class="text-right tabular-nums {onHand <= item.reorderPoint ? 'text-destructive' : ''}">
                                        {onHand}
                                        {item.unit}
                                    </TableCell>
                                    <TableCell class="text-right tabular-nums">{item.reorderPoint}</TableCell>
                                    <TableCell class="text-right tabular-nums">
                                        {formatRupiah(item.kind === 'raw' ? item.cost : rolledCost(erp.items, erp.boms, item.sku))}
                                    </TableCell>
                                </TableRow>
                            {/each}
                        </TableBody>
                    </Table>
                    <p class="mt-2 text-xs text-muted-foreground">Sub-assembly and finished costs are rolled up from their bills of materials.</p>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="purchasing" class="space-y-4">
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
                        <Button variant="outline" onclick={addDraftLine}><PlusIcon /> Add line</Button>
                        <Button onclick={createOrder}><PackageIcon /> Create draft PO</Button>
                    </div>
                </CardContent>
            </Card>

            <div class="grid gap-3">
                {#each erp.orders as po (po.id)}
                    {@const approver = nextApprover(po)}
                    <Card size="sm">
                        <CardContent class="space-y-3">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div class="flex items-center gap-2">
                                    <span class="font-mono text-sm font-semibold">{po.id}</span>
                                    <Badge variant={statusVariant[po.status]}>{po.status}</Badge>
                                    <span class="text-sm text-muted-foreground">{po.supplier}</span>
                                </div>
                                <span class="font-semibold tabular-nums">{formatRupiah(poTotal(po))}</span>
                            </div>
                            <ul class="space-y-0.5 text-xs text-muted-foreground">
                                {#each po.lines as line (line.sku)}
                                    <li>{line.qty} {unit(line.sku)} × {itemName(line.sku)} @ {formatRupiah(line.price)}</li>
                                {/each}
                            </ul>
                            <div class="flex flex-wrap items-center gap-1.5 text-xs">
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
                                    <Button size="sm" onclick={() => run(() => submitPo(erp, po.id))}>Submit for approval</Button>
                                {/if}
                                {#if approver}
                                    <Button size="sm" onclick={() => run(() => decidePo(erp, po.id, 'approved', now()))}>
                                        <CheckIcon /> Approve as {approver}
                                    </Button>
                                    <Button size="sm" variant="outline" onclick={() => run(() => decidePo(erp, po.id, 'rejected', now()))}>
                                        <XIcon /> Reject
                                    </Button>
                                {/if}
                                {#if po.status === 'approved'}
                                    <Button size="sm" onclick={() => run(() => receivePo(erp, po.id, now()))}><PackageIcon /> Receive goods</Button>
                                {/if}
                            </div>
                        </CardContent>
                    </Card>
                {/each}
            </div>
        </TabsContent>

        <TabsContent value="production" class="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle>Work order</CardTitle>
                    <CardDescription>Consumes the direct components and adds the product to stock.</CardDescription>
                </CardHeader>
                <CardContent class="space-y-4">
                    <div class="grid items-end gap-2 sm:grid-cols-[1fr_7rem_auto]">
                        <div class="grid gap-1">
                            <Label class="text-xs">Product</Label>
                            <Select bind:value={product} items={buildable} class="w-full" aria-label="Product" />
                        </div>
                        <div class="grid gap-1">
                            <Label class="text-xs">Quantity</Label>
                            <Input type="number" min={1} bind:value={() => qty, (v) => (qty = Math.max(1, Math.floor(Number(v) || 1)))} />
                        </div>
                        <Button disabled={missing.length > 0} onclick={() => run(() => produce(erp, product, qty, now()))}>Produce</Button>
                    </div>

                    <div class="grid gap-4 md:grid-cols-2">
                        <div>
                            <p class="mb-2 text-sm font-medium">Direct components</p>
                            <ul class="space-y-1 text-sm">
                                {#each erp.boms[product] ?? [] as line (line.sku)}
                                    {@const need = line.qty * qty}
                                    {@const have = levels[line.sku] ?? 0}
                                    <li class="flex justify-between gap-2">
                                        <span>{itemName(line.sku)}</span>
                                        <span class="tabular-nums {have < need ? 'text-destructive' : 'text-muted-foreground'}">
                                            {need} needed / {have} on hand
                                        </span>
                                    </li>
                                {/each}
                            </ul>
                        </div>
                        <div>
                            <p class="mb-2 text-sm font-medium">Exploded to raw materials</p>
                            <ul class="space-y-1 text-sm text-muted-foreground">
                                {#each raw as [sku, n] (sku)}
                                    <li class="flex justify-between gap-2">
                                        <span>{itemName(sku)}</span><span class="tabular-nums">{n} {unit(sku)}</span>
                                    </li>
                                {/each}
                            </ul>
                        </div>
                    </div>
                    {#if missing.length > 0}
                        <p class="text-xs text-destructive">
                            Short: {missing.map((m) => `${itemName(m.sku)} (${m.short})`).join(', ')}. Build the sub-assemblies first or buy raw
                            materials.
                        </p>
                    {/if}
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="ledger">
            <Card>
                <CardContent class="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Move</TableHead>
                                <TableHead>Time</TableHead>
                                <TableHead>Item</TableHead>
                                <TableHead>Reason</TableHead>
                                <TableHead>Reference</TableHead>
                                <TableHead class="text-right">Qty</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {#each erp.moves.slice(0, 60) as move (move.id)}
                                <TableRow>
                                    <TableCell class="font-mono text-xs">{move.id}</TableCell>
                                    <TableCell class="text-xs text-muted-foreground">{move.at.slice(0, 16).replace('T', ' ')}</TableCell>
                                    <TableCell>{itemName(move.sku)}</TableCell>
                                    <TableCell><Badge variant="outline">{move.reason}</Badge></TableCell>
                                    <TableCell class="font-mono text-xs">{move.ref}</TableCell>
                                    <TableCell class="text-right tabular-nums {move.qty < 0 ? 'text-destructive' : 'text-primary'}">
                                        {move.qty > 0 ? '+' : ''}{move.qty}
                                    </TableCell>
                                </TableRow>
                            {/each}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </TabsContent>
    </Tabs>
</DemoShell>
