<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Tabs, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.ts';
    import { Textarea } from '#lib/components/ui/textarea/index.ts';
    import { decodeBase64, encodeBase64 } from '#lib/base64.ts';
    import { ArrowsLeftRightIcon } from 'phosphor-svelte';

    type Mode = 'encode' | 'decode';

    let input = $state('');
    let mode = $state<Mode>('encode');
    let urlSafe = $state(false);

    const result = $derived.by(() => {
        if (input === '') {
            return { output: '', error: null as string | null };
        }

        try {
            return { output: mode === 'encode' ? encodeBase64(input, urlSafe) : decodeBase64(input), error: null as string | null };
        } catch (exception) {
            return { output: '', error: exception instanceof Error ? exception.message : 'Could not process the input.' };
        }
    });

    function swap() {
        if (result.output === '' || result.error !== null) {
            return;
        }

        input = result.output;
        mode = mode === 'encode' ? 'decode' : 'encode';
    }
</script>

<ToolPage slug="base64">
    <Card>
        <CardContent class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <Tabs bind:value={() => mode, (value) => (mode = value as Mode)}>
                    <TabsList>
                        <TabsTrigger value="encode">Encode</TabsTrigger>
                        <TabsTrigger value="decode">Decode</TabsTrigger>
                    </TabsList>
                </Tabs>

                <div class="flex items-center gap-4">
                    {#if mode === 'encode'}
                        <label class="flex items-center gap-2 text-sm">
                            <Checkbox bind:checked={urlSafe} />
                            URL-safe
                        </label>
                    {/if}
                    <Button type="button" variant="ghost" size="sm" onclick={swap} disabled={result.output === '' || result.error !== null}>
                        <ArrowsLeftRightIcon />
                        Swap
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onclick={() => (input = '')} disabled={input === ''}>Clear</Button>
                </div>
            </div>

            <div class="grid gap-4 lg:grid-cols-2">
                <div class="grid gap-2">
                    <Label for="base64-input">{mode === 'encode' ? 'Plain text' : 'Base64'}</Label>
                    <Textarea
                        id="base64-input"
                        bind:value={input}
                        spellcheck={false}
                        placeholder={mode === 'encode' ? 'Type or paste text to encode' : 'Paste Base64 to decode'}
                        class="min-h-48 font-mono"
                    />
                </div>

                <div class="grid gap-2">
                    <div class="flex items-center justify-between">
                        <Label for="base64-output">{mode === 'encode' ? 'Base64' : 'Plain text'}</Label>
                        <CopyButton value={result.output} />
                    </div>
                    <Textarea
                        id="base64-output"
                        value={result.error ?? result.output}
                        readonly
                        aria-invalid={result.error !== null}
                        placeholder="Result appears here"
                        class="min-h-48 font-mono"
                    />
                </div>
            </div>

            {#if result.error}
                <p class="text-sm text-destructive">{result.error}</p>
            {/if}
        </CardContent>
    </Card>
</ToolPage>
