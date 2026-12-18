<script lang="ts">
    import { demoPath, portfolioDemos } from '#lib/portfolio.ts';
    import { ArrowSquareOutIcon } from 'phosphor-svelte';
</script>

<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {#each portfolioDemos as demo (demo.slug)}
        <a
            href={demoPath(demo.slug)}
            target="_blank"
            rel="noopener noreferrer"
            data-accent={demo.accent}
            class="group flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-xs transition-all hover:border-primary hover:shadow-md"
        >
            <span class="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <demo.icon class="size-5" />
            </span>
            <div class="space-y-1">
                <h3 class="font-semibold group-hover:text-primary">{demo.title}</h3>
                <p class="text-sm leading-snug text-muted-foreground">{demo.tagline}</p>
            </div>
            <span class="mt-auto flex items-center gap-1 text-xs font-medium text-primary">
                Open app in a new tab
                <ArrowSquareOutIcon class="size-3" />
            </span>
        </a>
    {/each}
</div>
