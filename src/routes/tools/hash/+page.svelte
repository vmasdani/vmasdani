<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Alert, AlertDescription, AlertTitle } from '#lib/components/ui/alert/index.ts';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Textarea } from '#lib/components/ui/textarea/index.ts';
    import {
        BCRYPT_DEFAULT_COST,
        BCRYPT_MAX_COST,
        BCRYPT_MIN_COST,
        generatePasswordHash,
        HASH_ALGORITHMS,
        hashAll,
        PASSWORD_HASH_ALGORITHMS,
        verifyPasswordHash,
        type HashAlgorithm,
        type PasswordHashAlgorithm,
        type PasswordVerifyResult,
    } from '#lib/hash.ts';
    import { CheckCircleIcon, WarningOctagonIcon, XCircleIcon } from 'phosphor-svelte';

    let input = $state('');
    let hashes = $state<Record<HashAlgorithm, string> | null>(null);
    let algorithm = $state<PasswordHashAlgorithm>('bcrypt');
    let cost = $state(String(BCRYPT_DEFAULT_COST));
    let generatePassword = $state('');
    let generatedHash = $state('');
    let generating = $state(false);
    let generateError = $state<string | null>(null);
    let hash = $state('');
    let password = $state('');
    let verifying = $state(false);
    let result = $state<PasswordVerifyResult | null>(null);
    let failure = $state<string | null>(null);

    $effect(() => {
        if (input === '') {
            hashes = null;

            return;
        }

        let active = true;

        void hashAll(input).then((value) => {
            if (active) {
                hashes = value;
            }
        });

        return () => {
            active = false;
        };
    });

    async function generate(event: SubmitEvent) {
        event.preventDefault();
        generating = true;
        generateError = null;

        try {
            generatedHash = await generatePasswordHash(generatePassword, algorithm, Number(cost));
        } catch (error) {
            generatedHash = '';
            generateError = error instanceof Error ? error.message : 'Could not generate a hash.';
        } finally {
            generating = false;
        }
    }

    async function verify(event: SubmitEvent) {
        event.preventDefault();
        verifying = true;
        failure = null;
        result = null;

        try {
            result = await verifyPasswordHash(password, hash);
        } catch (error) {
            failure = error instanceof Error ? error.message : 'Could not verify that hash.';
        } finally {
            verifying = false;
        }
    }
</script>

<ToolPage slug="hash">
    <div class="grid gap-4 lg:grid-cols-2">
        <div class="space-y-3">
            <Card>
                <CardContent class="grid gap-2">
                    <Label for="hash-input">Text</Label>
                    <Textarea
                        id="hash-input"
                        bind:value={input}
                        spellcheck={false}
                        placeholder="Type or paste text to hash"
                        class="min-h-32 font-mono"
                    />
                </CardContent>
            </Card>

            {#each HASH_ALGORITHMS as name (name)}
                <Card>
                    <CardContent class="space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="text-sm font-medium">{name}</span>
                            <CopyButton value={hashes?.[name] ?? ''} />
                        </div>
                        <code class="block overflow-x-auto rounded-none border bg-muted/50 p-3 font-mono text-xs break-all">
                            {hashes?.[name] ?? '—'}
                        </code>
                    </CardContent>
                </Card>
            {/each}

            <p class="text-xs text-muted-foreground">SHA hashes are computed in your browser with the Web Crypto API. Nothing is sent anywhere.</p>

            <form onsubmit={generate}>
                <Card>
                    <CardContent class="space-y-4">
                        <span class="text-sm font-medium">Password hash</span>

                        <div class="grid gap-2">
                            <Label for="generate-algorithm">Algorithm</Label>
                            <Select bind:value={algorithm} items={PASSWORD_HASH_ALGORITHMS} id="generate-algorithm" class="w-full" />
                        </div>

                        {#if algorithm === 'bcrypt'}
                            <div class="grid gap-2">
                                <Label for="generate-cost">Cost</Label>
                                <Input
                                    id="generate-cost"
                                    type="number"
                                    min={BCRYPT_MIN_COST}
                                    max={BCRYPT_MAX_COST}
                                    bind:value={() => cost, (value) => (cost = value == null ? '' : String(value))}
                                    class="w-24"
                                />
                            </div>
                        {/if}

                        <div class="grid gap-2">
                            <Label for="generate-password">Password</Label>
                            <Input
                                id="generate-password"
                                type="password"
                                autocomplete="off"
                                bind:value={generatePassword}
                                placeholder="Password to hash"
                                required
                            />
                        </div>

                        <Button type="submit" disabled={generating || generatePassword === ''}>
                            {generating ? 'Generating...' : 'Generate hash'}
                        </Button>

                        {#if generateError}
                            <Alert variant="destructive">
                                <WarningOctagonIcon />
                                <AlertTitle>Could not generate</AlertTitle>
                                <AlertDescription>{generateError}</AlertDescription>
                            </Alert>
                        {/if}

                        <div class="space-y-2">
                            <div class="flex items-center justify-between">
                                <span class="text-xs text-muted-foreground">Generated hash</span>
                                <CopyButton value={generatedHash} />
                            </div>
                            <code class="block overflow-x-auto rounded-none border bg-muted/50 p-3 font-mono text-xs break-all">
                                {generatedHash || '—'}
                            </code>
                        </div>

                        <p class="text-xs text-muted-foreground">
                            Generated in your browser with WebAssembly (hash-wasm) and a fresh random salt on every call. Defaults match PHP&apos;s
                            password_hash. The password never leaves this page.
                        </p>
                    </CardContent>
                </Card>
            </form>
        </div>

        <form onsubmit={verify} class="space-y-3">
            <Card>
                <CardContent class="space-y-4">
                    <div class="grid gap-2">
                        <Label for="verify-hash">Hash</Label>
                        <Textarea
                            id="verify-hash"
                            bind:value={hash}
                            spellcheck={false}
                            placeholder="$2y$10$..."
                            class="min-h-24 font-mono"
                            required
                        />
                    </div>

                    <div class="grid gap-2">
                        <Label for="verify-password">Password</Label>
                        <Input
                            id="verify-password"
                            type="password"
                            autocomplete="off"
                            bind:value={password}
                            placeholder="Candidate password"
                            required
                        />
                    </div>

                    <Button type="submit" disabled={verifying}>
                        {verifying ? 'Verifying...' : 'Verify'}
                    </Button>
                </CardContent>
            </Card>

            {#if failure}
                <Alert variant="destructive">
                    <WarningOctagonIcon />
                    <AlertTitle>Could not verify</AlertTitle>
                    <AlertDescription>{failure}</AlertDescription>
                </Alert>
            {/if}

            {#if result}
                <Alert variant={result.matches ? 'success' : 'destructive'}>
                    {#if result.matches}
                        <CheckCircleIcon />
                    {:else}
                        <XCircleIcon />
                    {/if}
                    <AlertTitle>{result.matches ? 'Match' : 'No match'}</AlertTitle>
                    <AlertDescription class="flex flex-wrap items-center gap-2">
                        <span>{result.matches ? 'The password matches this hash.' : 'The password does not match this hash.'}</span>
                        <Badge variant="outline">{result.detected}</Badge>
                    </AlertDescription>
                </Alert>
            {/if}

            <p class="text-xs text-muted-foreground">
                Verification runs in your browser. The algorithm (bcrypt $2a$/$2b$/$2y$, Argon2i/id/d) is detected from the hash prefix, and neither
                the hash nor the password leaves this page.
            </p>
        </form>
    </div>
</ToolPage>
