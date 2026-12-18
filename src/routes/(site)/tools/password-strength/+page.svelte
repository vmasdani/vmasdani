<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Label } from '#lib/components/ui/label/index.ts';
    import { analyzePassword, checkBreaches } from '#lib/password-strength.ts';
    import { CheckCircleIcon, EyeIcon, EyeSlashIcon, ShieldWarningIcon, SpinnerGapIcon } from 'phosphor-svelte';

    type BreachState =
        | { status: 'idle' }
        | { status: 'checking' }
        | { status: 'safe' }
        | { status: 'pwned'; count: number }
        | { status: 'unavailable' };

    const SCORES = [
        { label: 'Very weak', bar: 'bg-red-500', text: 'text-red-500' },
        { label: 'Weak', bar: 'bg-orange-500', text: 'text-orange-500' },
        { label: 'Fair', bar: 'bg-yellow-500', text: 'text-yellow-600 dark:text-yellow-500' },
        { label: 'Strong', bar: 'bg-lime-500', text: 'text-lime-600 dark:text-lime-500' },
        { label: 'Very strong', bar: 'bg-green-500', text: 'text-green-600 dark:text-green-500' },
    ];

    function formatGuesses(guesses: number): string {
        if (!Number.isFinite(guesses)) {
            return 'practically infinite';
        }

        if (guesses >= 1e15) {
            return guesses.toExponential(2).replace('e+', ' x 10^');
        }

        return Math.round(guesses).toLocaleString();
    }

    let password = $state('');
    let visible = $state(false);
    let breach = $state<BreachState>({ status: 'idle' });

    const analysis = $derived(analyzePassword(password));
    const style = $derived(SCORES[analysis.score]);

    $effect(() => {
        const current = password;

        if (current.length < 4) {
            breach = { status: 'idle' };

            return;
        }

        const controller = new AbortController();
        breach = { status: 'checking' };

        const timer = setTimeout(async () => {
            const count = await checkBreaches(current, controller.signal);

            if (controller.signal.aborted) {
                return;
            }

            if (count === null) {
                breach = { status: 'unavailable' };
            } else if (count > 0) {
                breach = { status: 'pwned', count };
            } else {
                breach = { status: 'safe' };
            }
        }, 500);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    });
</script>

{#snippet metric(label: string, value: string)}
    <div class="rounded-md border p-3">
        <div class="text-xs text-muted-foreground">{label}</div>
        <div class="mt-1 text-lg font-semibold tabular-nums">{value}</div>
    </div>
{/snippet}

<Seo
    title="Password Strength Check"
    description="Check how strong a password is and whether it has appeared in a data breach. Everything runs in your browser."
/>

<div class="space-y-6">
    <div class="space-y-1">
        <h1 class="text-2xl font-semibold tracking-tight">How strong is my password?</h1>
        <p class="text-sm text-muted-foreground">
            Estimate the strength of a password and check it against known data breaches. Nothing is sent to this server.
        </p>
    </div>

    <Card>
        <CardContent class="space-y-5">
            <div class="grid gap-2">
                <Label for="password">Password</Label>
                <div class="relative">
                    <Input
                        id="password"
                        type={visible ? 'text' : 'password'}
                        bind:value={password}
                        autocomplete="new-password"
                        spellcheck={false}
                        placeholder="Type a password to test"
                        class="h-11 pr-10 text-sm"
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onclick={() => (visible = !visible)}
                        aria-label={visible ? 'Hide password' : 'Show password'}
                        class="absolute top-1/2 right-1 size-8 -translate-y-1/2"
                    >
                        {#if visible}
                            <EyeSlashIcon class="size-4" />
                        {:else}
                            <EyeIcon class="size-4" />
                        {/if}
                    </Button>
                </div>
            </div>

            {#if password.length > 0}
                <div class="space-y-3">
                    <div class="flex items-center justify-between text-sm">
                        <span class="font-medium {style.text}">{style.label}</span>
                        <span class="text-muted-foreground tabular-nums">{Math.round(analysis.entropy)} bits of entropy</span>
                    </div>

                    <div class="flex gap-1">
                        {#each SCORES as segment, index (segment.label)}
                            <div class="h-2 flex-1 rounded-full transition-colors {index <= analysis.score ? style.bar : 'bg-muted'}"></div>
                        {/each}
                    </div>
                </div>
            {/if}

            {#if breach.status === 'checking'}
                <div class="flex items-center gap-2 text-sm text-muted-foreground">
                    <SpinnerGapIcon class="size-4 animate-spin" />
                    Checking breach databases...
                </div>
            {:else if breach.status === 'safe'}
                <div class="flex items-center gap-2 text-sm text-green-600 dark:text-green-500">
                    <CheckCircleIcon class="size-4" />
                    Not found in known data breaches.
                </div>
            {:else if breach.status === 'pwned'}
                <div class="flex items-center gap-2 text-sm font-medium text-destructive">
                    <ShieldWarningIcon class="size-4" />
                    Found in {breach.count.toLocaleString()} known data breaches. Do not use this password.
                </div>
            {:else if breach.status === 'unavailable'}
                <div class="text-sm text-muted-foreground">Breach check unavailable right now.</div>
            {/if}
        </CardContent>
    </Card>

    {#if password.length > 0}
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {@render metric('Entropy', `${Math.round(analysis.entropy)} bits`)}
            {@render metric('Character pool', `${analysis.pool}`)}
            {@render metric('Online guesses', analysis.onlineCrackTime)}
            {@render metric('Offline guesses', analysis.offlineCrackTime)}
        </div>

        <p class="text-xs text-muted-foreground">
            A brute-force estimate of {formatGuesses(analysis.guesses)} guesses. &ldquo;Online&rdquo; assumes a throttled login form (100 guesses/second);
            &ldquo;offline&rdquo; assumes an attacker with your stolen hash on a fast GPU rig (10 billion/second).
        </p>

        {#if analysis.warnings.length > 0}
            <Card class="border-destructive/40">
                <CardContent class="space-y-1.5">
                    {#each analysis.warnings as warning (warning)}
                        <p class="flex items-start gap-2 text-sm text-destructive">
                            <ShieldWarningIcon class="mt-0.5 size-4 shrink-0" />
                            {warning}
                        </p>
                    {/each}
                </CardContent>
            </Card>
        {/if}

        {#if analysis.suggestions.length > 0}
            <Card>
                <CardHeader>
                    <CardTitle class="text-sm">How to make it stronger</CardTitle>
                </CardHeader>
                <CardContent>
                    <ul class="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                        {#each analysis.suggestions as suggestion (suggestion)}
                            <li>{suggestion}</li>
                        {/each}
                    </ul>
                </CardContent>
            </Card>
        {/if}
    {/if}

    <Card>
        <CardHeader>
            <CardTitle class="text-sm">How this is calculated</CardTitle>
        </CardHeader>
        <CardContent class="space-y-2 text-sm text-muted-foreground">
            <p>
                <span class="font-medium text-foreground">Entropy.</span> The base score is
                <code class="rounded bg-muted px-1 py-0.5 text-xs">length x log2(character pool)</code>, where the pool counts the lower-case,
                upper-case, digit and symbol alphabets you actually use.
            </p>
            <p>
                <span class="font-medium text-foreground">Pattern penalties.</span> Entropy is reduced for repeated characters, straight sequences (<code
                    class="rounded bg-muted px-1 py-0.5 text-xs"
                >
                    abc
                </code>, <code class="rounded bg-muted px-1 py-0.5 text-xs">qwerty</code>,
                <code class="rounded bg-muted px-1 py-0.5 text-xs">1234</code>), dates and years, a repeated block, and using only one or two
                character classes.
            </p>
            <p>
                <span class="font-medium text-foreground">Common passwords.</span> A password on a known common list is capped at a handful of bits no
                matter how it is typed.
            </p>
            <p>
                <span class="font-medium text-foreground">Breach check.</span> We hash the password with SHA-1 <em>inside your browser</em> and send
                only the first five characters of that hash to the
                <a
                    href="https://haveibeenpwned.com/Passwords"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-primary underline-offset-4 hover:underline"
                >
                    Have I Been Pwned
                </a>
                range API. The password itself never leaves your device.
            </p>
            <p class="text-xs">
                This is a transparent heuristic, close in spirit to zxcvbn but smaller. Treat it as good guidance, not a guarantee. For real accounts,
                use a password manager and a long, unique passphrase.
            </p>
        </CardContent>
    </Card>
</div>
