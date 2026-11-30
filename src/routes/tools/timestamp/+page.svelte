<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { dateToTimestamps, nowTimestamps, parseTimestampInput } from '#lib/timestamp.ts';
    import { ClockIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    interface Fields {
        seconds: number;
        milliseconds: number;
        iso: string;
        local: string;
        utc: string;
    }

    function fieldsFor(date: Date): Fields {
        const { seconds, milliseconds } = dateToTimestamps(date);

        return {
            seconds,
            milliseconds,
            iso: date.toISOString(),
            local: date.toLocaleString(),
            utc: date.toUTCString(),
        };
    }

    function rowsFor(fields: Fields): { label: string; value: string }[] {
        return [
            { label: 'Unix seconds', value: String(fields.seconds) },
            { label: 'Unix milliseconds', value: String(fields.milliseconds) },
            { label: 'ISO 8601', value: fields.iso },
            { label: 'Local time', value: fields.local },
            { label: 'UTC', value: fields.utc },
        ];
    }

    let input = $state('');
    let now = $state<ReturnType<typeof nowTimestamps> | null>(null);

    onMount(() => {
        now = nowTimestamps();

        const id = window.setInterval(() => (now = nowTimestamps()), 1000);

        return () => window.clearInterval(id);
    });

    const nowFields = $derived<Fields | null>(now === null ? null : fieldsFor(new Date(now.milliseconds)));

    const parsed = $derived.by(() => {
        const trimmed = input.trim();

        if (trimmed === '') {
            return { fields: null as Fields | null, error: null as string | null };
        }

        const date = parseTimestampInput(trimmed);

        if (date === null) {
            return { fields: null, error: 'Could not understand that value. Use a Unix timestamp or a date string.' };
        }

        return { fields: fieldsFor(date), error: null };
    });
</script>

{#snippet renderFields(fields: Fields)}
    <div class="divide-y divide-border">
        {#each rowsFor(fields) as row (row.label)}
            <div class="flex items-center justify-between gap-3 py-2">
                <div class="min-w-0">
                    <div class="text-xs text-muted-foreground">{row.label}</div>
                    <div class="truncate font-mono text-sm">{row.value}</div>
                </div>
                <CopyButton value={row.value} />
            </div>
        {/each}
    </div>
{/snippet}

<ToolPage slug="timestamp">
    <Card>
        <CardHeader>
            <CardTitle class="flex items-center gap-2 text-sm">
                <ClockIcon class="size-4" />
                Current time
            </CardTitle>
        </CardHeader>
        <CardContent class="space-y-2">
            {#if nowFields === null}
                <div class="h-40 animate-pulse bg-muted/40"></div>
            {:else}
                {@render renderFields(nowFields)}
            {/if}
        </CardContent>
    </Card>

    <Card>
        <CardContent class="space-y-4">
            <div class="grid gap-2">
                <Label for="timestamp-input">Convert a timestamp or date</Label>
                <div class="flex flex-wrap gap-2">
                    <Input
                        id="timestamp-input"
                        bind:value={input}
                        spellcheck={false}
                        placeholder="1700000000 or 2023-11-14T22:13:20Z"
                        class="h-10 flex-1 font-mono"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        onclick={() => {
                            if (now !== null) {
                                input = String(now.seconds);
                            }
                        }}
                        disabled={now === null}
                    >
                        Use now
                    </Button>
                </div>
            </div>

            {#if parsed.error}
                <p class="text-sm text-destructive">{parsed.error}</p>
            {/if}

            {#if parsed.fields !== null}
                {@render renderFields(parsed.fields)}
            {/if}
        </CardContent>
    </Card>

    <p class="text-xs text-muted-foreground">A value of 1,000,000,000,000 or larger is treated as milliseconds; smaller values as seconds.</p>
</ToolPage>
