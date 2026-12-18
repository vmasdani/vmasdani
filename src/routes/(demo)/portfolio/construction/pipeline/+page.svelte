<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { seedProjects, type TenderStatus } from '#lib/portfolio/construction.ts';
    import { construction, todayIso } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiahShort } from '#lib/portfolio/money.ts';
    import { PlusIcon } from 'phosphor-svelte';

    /** Newest cards per column; the register has the rest. */
    const CAP = 6;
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

        const next = Math.max(0, ...construction.data.projects.map((p) => Number(p.id.replace(/\D/g, '')) || 0)) + 1;
        const id = `c${String(next).padStart(3, '0')}`;
        construction.data.projects.unshift({
            ...seedProjects()[4],
            id,
            year: Number(todayIso().slice(0, 4)),
            stage: 0,
            name: name.trim(),
            client: client.trim() || 'New client',
            contractValue: value,
            startDate: todayIso(),
            budget: [],
        });
        name = '';
        client = '';
    }
</script>

<div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
    {#each columns as column (column.value)}
        {@const all = construction.data.projects.filter((p) => p.tender === column.value).sort((a, b) => b.startDate.localeCompare(a.startDate))}
        {@const items = all.slice(0, CAP)}
        <div class="space-y-2 rounded-2xl bg-muted/40 p-3">
            <div class="flex items-center justify-between px-1">
                <p class="font-semibold">{column.label}</p>
                <span class="text-xs text-muted-foreground">
                    {all.length} · {formatRupiahShort(all.reduce((n, p) => n + p.contractValue, 0))}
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
            {#if all.length > CAP}
                <a
                    href="/portfolio/construction/register"
                    class="block rounded-xl border border-dashed px-3 py-2 text-center text-xs text-muted-foreground hover:border-primary hover:text-primary"
                >
                    +{all.length - CAP} older in the project register
                </a>
            {/if}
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
