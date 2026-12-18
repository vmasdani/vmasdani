<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Tabs, TabsList, TabsTrigger } from '#lib/components/ui/tabs/index.ts';
    import { Textarea } from '#lib/components/ui/textarea/index.ts';
    import { decodeUrl, encodeUrl, type UrlEncodeMode } from '#lib/url-codec.ts';
    import { ArrowsLeftRightIcon } from 'phosphor-svelte';

    type Mode = 'encode' | 'decode';

    const ENCODE_MODES: { value: UrlEncodeMode; label: string }[] = [
        { value: 'component', label: 'Component / query' },
        { value: 'full', label: 'Full URL' },
    ];

    let input = $state('');
    let mode = $state<Mode>('encode');
    let encodeMode = $state<UrlEncodeMode>('component');

    const result = $derived.by(() => {
        if (input === '') {
            return { output: '', error: null as string | null };
        }

        try {
            return { output: mode === 'encode' ? encodeUrl(input, encodeMode) : decodeUrl(input), error: null as string | null };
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

<ToolPage slug="url-encode">
    <Card>
        <CardContent class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <Tabs bind:value={() => mode, (value) => (mode = value as Mode)}>
                    <TabsList>
                        <TabsTrigger value="encode">Encode</TabsTrigger>
                        <TabsTrigger value="decode">Decode</TabsTrigger>
                    </TabsList>
                </Tabs>

                <div class="flex items-center gap-3">
                    {#if mode === 'encode'}
                        <Select bind:value={encodeMode} items={ENCODE_MODES} class="w-44" aria-label="Encoding scope" />
                    {/if}
                    <Button type="button" variant="ghost" size="sm" onclick={swap} disabled={result.output === '' || result.error !== null}>
                        <ArrowsLeftRightIcon />
                        Swap
                    </Button>
                </div>
            </div>

            <div class="grid gap-4 lg:grid-cols-2">
                <div class="grid gap-2">
                    <Label for="url-input">{mode === 'encode' ? 'Plain text / URL' : 'Encoded text'}</Label>
                    <Textarea
                        id="url-input"
                        bind:value={input}
                        spellcheck={false}
                        placeholder={mode === 'encode' ? 'Type or paste text to encode' : 'Paste percent-encoded text'}
                        class="min-h-48 font-mono"
                    />
                </div>

                <div class="grid gap-2">
                    <div class="flex items-center justify-between">
                        <Label for="url-output">{mode === 'encode' ? 'Encoded' : 'Decoded'}</Label>
                        <CopyButton value={result.output} />
                    </div>
                    <Textarea
                        id="url-output"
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
