<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { seedProjects, type TenderStatus } from '#lib/portfolio/construction.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiahShort } from '#lib/portfolio/money.ts';
    import { PlusIcon } from 'phosphor-svelte';

    const columns: { value: TenderStatus; label: string }[] = [
        { value: 'prospect', label: 'Prospect' },
        { value: 'bidding', label: 'Bidding' },
        { value: 'won', label: 'Won' },
        { value: 'lost', label: 'Lost' },
    ];

    let name = $state('');
    let client = $state('');
    let value = $state(1_000_000_000);

    function addProspect() {
        if (name.trim() === '') {
            return;
        }

        const id = crypto.randomUUID();
        construction.data.projects.push({
            ...seedProjects()[4],
            id,
            name: name.trim(),
            client: client.trim() || 'New client',
            contractValue: value,
            startDate: new Date().toISOString().slice(0, 10),
            budget: [],
        });
        name = '';
        client = '';
    }
</script>

<div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
    {#each columns as column (column.value)}
        {@const items = construction.data.projects.filter((p) => p.tender === column.value)}
        <div class="space-y-2 rounded-2xl bg-muted/40 p-3">
            <div class="flex items-center justify-between px-1">
                <p class="font-semibold">{column.label}</p>
                <span class="text-xs text-muted-foreground">
                    {items.length} · {formatRupiahShort(items.reduce((n, p) => n + p.contractValue, 0))}
                </span>
            </div>
            {#each items as p (p.id)}
                <Card size="sm">
                    <CardContent class="space-y-2">
                        <p class="font-medium leading-tight">{p.name}</p>
                        <p class="text-xs text-muted-foreground">{p.client} · {p.region}</p>
                        <p class="tabular-nums">{formatRupiahShort(p.contractValue)}</p>
                        <Select
                            value={p.tender}
                            items={columns}
                            onValueChange={(v) => (p.tender = v as TenderStatus)}
                            size="sm"
                            class="w-full"
                            aria-label="Move to"
                        />
                    </CardContent>
                </Card>
            {:else}
                <p class="px-1 py-4 text-center text-xs text-muted-foreground">Empty</p>
            {/each}
        </div>
    {/each}
</div>

<Card class="max-w-xl">
    <CardHeader><CardTitle>New prospect</CardTitle></CardHeader>
    <CardContent class="grid gap-2 sm:grid-cols-2">
        <Input bind:value={name} placeholder="Project name" aria-label="Project name" />
        <Input bind:value={client} placeholder="Client" aria-label="Client" />
        <Input type="number" step={10_000_000} bind:value={() => value, (v) => (value = Number(v))} aria-label="Contract value" />
        <Button onclick={addProspect}><PlusIcon /> Add to pipeline</Button>
    </CardContent>
</Card>
