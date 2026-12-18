<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { portfolioDemos } from '#lib/portfolio.ts';
    import { demoAppearance } from '#lib/portfolio/demo-appearance.svelte.ts';
    import { ArrowCounterClockwiseIcon, ArrowLeftIcon, MoonIcon, SunIcon } from 'phosphor-svelte';
    import { onMount, type Snippet } from 'svelte';

    interface Props {
        slug: string;
        /** Clears the demo's saved data back to the seed. */
        onreset?: () => void;
        actions?: Snippet;
        children: Snippet;
    }

    /**
     * Shell for every /portfolio/{slug} demo: SEO from the registry, the demo's
     * accent colour, its own light/dark toggle (dark by default) and a reset.
     */
    let { slug, onreset, actions, children }: Props = $props();

    const demo = $derived(portfolioDemos.find((entry) => entry.slug === slug));

    // The demo body renders only in the browser: its state comes from localStorage,
    // the clock and random seeds, which would not match the prerendered HTML.
    let mounted = $state(false);

    onMount(() => {
        mounted = true;

        return demoAppearance.enter(demo?.accent ?? 'blue');
    });

    function reset() {
        if (confirm('Reset this demo? Your changes, saved only in this browser, will be replaced by the sample data.')) {
            onreset?.();
        }
    }
</script>

<Seo title={demo?.title ?? 'Demo'} description={demo?.description ?? ''} />

<div data-accent={demo?.accent} class="space-y-6 text-foreground">
    <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="space-y-2">
            <a href="/portfolio" class="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
                <ArrowLeftIcon class="size-3" />
                Portfolio
            </a>
            <h1 class="flex items-center gap-2 text-2xl font-semibold tracking-tight">
                {#if demo}
                    <span class="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <demo.icon class="size-5" />
                    </span>
                {/if}
                {demo?.title}
            </h1>
            <p class="max-w-3xl text-sm text-muted-foreground">{demo?.description}</p>
            <div class="flex flex-wrap gap-1.5">
                <Badge variant="outline">Runs in your browser</Badge>
                <Badge variant="outline">Fake data</Badge>
                <Badge variant="outline">Saved in localStorage only</Badge>
            </div>
        </div>

        <div class="flex items-center gap-2">
            {@render actions?.()}
            <Button variant="outline" size="icon" onclick={() => demoAppearance.toggle()} aria-label="Toggle light or dark mode">
                {#if demoAppearance.current === 'dark'}
                    <SunIcon />
                {:else}
                    <MoonIcon />
                {/if}
            </Button>
            {#if onreset}
                <Button variant="outline" onclick={reset}>
                    <ArrowCounterClockwiseIcon />
                    Reset demo
                </Button>
            {/if}
        </div>
    </div>

    {#if mounted}
        {@render children()}
    {:else}
        <div class="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">Loading demo…</div>
    {/if}
</div>
