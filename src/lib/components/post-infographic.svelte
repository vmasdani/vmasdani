<script lang="ts">
    import type { InfographicPoint } from '#lib/blog.ts';

    let { points, heading = 'At a glance' }: { points: InfographicPoint[]; heading?: string } = $props();
</script>

{#if points.length > 0}
    <section aria-label={heading} class="rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-background p-5 sm:p-6">
        <h2 class="text-xs font-semibold tracking-widest text-muted-foreground uppercase">{heading}</h2>

        <ol class="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {#each points as point, index (`${point.label}-${index}`)}
                <li class="flex items-center gap-3 rounded-xl border bg-background px-3.5 py-3 shadow-xs">
                    <span aria-hidden="true" class="w-8 shrink-0 text-center text-2xl leading-none">{point.emoji || '•'}</span>
                    <p class="min-w-0 text-sm leading-snug font-medium">{point.label}</p>
                </li>
            {/each}
        </ol>
    </section>
{/if}
