<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Textarea } from '#lib/components/ui/textarea/index.ts';
    import { generateIdentifiers, type IdentifierKind } from '#lib/identifiers.ts';
    import { ArrowsClockwiseIcon } from 'phosphor-svelte';

    const KINDS: { value: IdentifierKind; label: string }[] = [
        { value: 'uuid-v4', label: 'UUID v4 (random)' },
        { value: 'uuid-v7', label: 'UUID v7 (time-ordered)' },
        { value: 'ulid', label: 'ULID (time-ordered)' },
    ];

    let kind = $state<IdentifierKind>('uuid-v4');
    let count = $state(10);
    let uppercase = $state(false);
    let values = $state<string[]>([]);
    let attempt = $state(0);

    $effect(() => {
        // Read `attempt` so the Generate button re-runs this effect.
        void attempt;
        values = generateIdentifiers(kind, count, uppercase);
    });

    const output = $derived(values.join('\n'));
</script>

<ToolPage slug="uuid">
    <Card>
        <CardContent class="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <div class="grid gap-2">
                <Label for="uuid-kind">Type</Label>
                <Select bind:value={kind} items={KINDS} id="uuid-kind" class="w-full" />
            </div>

            <div class="grid gap-2">
                <Label for="uuid-count">How many</Label>
                <Input id="uuid-count" type="number" min={1} max={500} bind:value={() => count, (value) => (count = Number(value))} class="w-28" />
            </div>

            <Button type="button" variant="outline" onclick={() => (attempt += 1)}>
                <ArrowsClockwiseIcon />
                Generate
            </Button>

            <label class="flex items-center gap-2 text-sm sm:col-span-3">
                <Checkbox bind:checked={uppercase} />
                Uppercase output
            </label>
        </CardContent>
    </Card>

    <Card>
        <CardContent class="space-y-2">
            <div class="flex items-center justify-between">
                <Label for="uuid-output">Result</Label>
                <CopyButton value={output} />
            </div>
            <Textarea id="uuid-output" value={output} readonly spellcheck={false} class="min-h-48 font-mono" />
        </CardContent>
    </Card>

    <p class="text-xs text-muted-foreground">
        Generated locally with your browser&apos;s secure random number generator. UUID v7 and ULID sort by creation time.
    </p>
</ToolPage>
