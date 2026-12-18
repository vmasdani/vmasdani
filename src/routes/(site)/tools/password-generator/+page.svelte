<script lang="ts">
    import ToolPage from '#lib/components/tool-page.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent } from '#lib/components/ui/card/index.ts';
    import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
    import { CopyButton } from '#lib/components/ui/copy-button/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { DEFAULT_PASSWORD_OPTIONS, generatePassword, poolEntropy, selectedPools, type PasswordOptions } from '#lib/password-generator.ts';
    import { analyzePassword } from '#lib/password-strength.ts';
    import { ArrowsClockwiseIcon } from 'phosphor-svelte';

    const OPTION_LABELS: { key: keyof Omit<PasswordOptions, 'length'>; label: string }[] = [
        { key: 'lowercase', label: 'Lowercase (a-z)' },
        { key: 'uppercase', label: 'Uppercase (A-Z)' },
        { key: 'digits', label: 'Digits (0-9)' },
        { key: 'symbols', label: 'Symbols (!@#$)' },
        { key: 'excludeAmbiguous', label: 'Exclude look-alikes (I l 1 O 0 o)' },
    ];

    let length = $state(DEFAULT_PASSWORD_OPTIONS.length);
    let flags = $state({
        lowercase: true,
        uppercase: true,
        digits: true,
        symbols: true,
        excludeAmbiguous: false,
    });
    let password = $state('');
    let attempt = $state(0);

    const options = $derived<PasswordOptions>({ length, ...flags });

    $effect(() => {
        // Read `attempt` so the Generate button re-runs this effect.
        void attempt;

        try {
            password = generatePassword(options);
        } catch {
            password = '';
        }
    });

    const poolSize = $derived(selectedPools(options).join('').length);
    const entropy = $derived(poolSize > 0 ? poolEntropy(length, poolSize) : 0);
    const analysis = $derived(analyzePassword(password));
</script>

<ToolPage slug="password-generator">
    <Card>
        <CardContent class="space-y-4">
            <div class="flex flex-wrap items-center gap-2">
                <Input
                    readonly
                    value={password}
                    aria-label="Generated password"
                    class="h-11 flex-1 font-mono text-sm"
                    placeholder="Select at least one character set"
                />
                <Button type="button" variant="outline" onclick={() => (attempt += 1)}>
                    <ArrowsClockwiseIcon />
                    Generate
                </Button>
                <CopyButton value={password} class="h-8" />
            </div>

            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>
                    Pool size: <span class="text-foreground tabular-nums">{poolSize}</span>
                </span>
                <span>
                    Entropy: <span class="text-foreground tabular-nums">{Math.round(entropy)} bits</span>
                </span>
                {#if password !== ''}
                    <span>Strength: {analysis.verdict.replace('-', ' ')}</span>
                {/if}
            </div>
        </CardContent>
    </Card>

    <Card>
        <CardContent class="space-y-4">
            <div class="grid max-w-xs gap-2">
                <Label for="password-length">Length</Label>
                <Input id="password-length" type="number" min={4} max={256} bind:value={() => length, (value) => (length = Number(value))} />
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
                {#each OPTION_LABELS as { key, label } (key)}
                    <label class="flex items-center gap-2 text-sm">
                        <Checkbox bind:checked={flags[key]} />
                        {label}
                    </label>
                {/each}
            </div>

            <p class="text-xs text-muted-foreground">
                Passwords are generated locally with your browser&apos;s secure random number generator. Check the strength of an existing password
                with the <a href="/tools/password-strength" class="text-primary underline-offset-4 hover:underline">Password Strength</a> tool.
            </p>
        </CardContent>
    </Card>
</ToolPage>
