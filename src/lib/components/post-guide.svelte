<script lang="ts" module>
    import type { GuideTone } from '#lib/blog.ts';
    import { CheckCircleIcon, WarningIcon, XCircleIcon } from 'phosphor-svelte';

    interface ToneStyle {
        icon: typeof CheckCircleIcon;
        header: string;
        badge: string;
        tip: string;
        note: string;
        border: string;
    }

    /** Green = always do, amber = depends on context, red = never do. Each tone has a dark-mode pair. */
    const tones: Record<GuideTone, ToneStyle> = {
        do: {
            icon: CheckCircleIcon,
            header: 'bg-emerald-600 text-white dark:bg-emerald-700',
            badge: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950',
            tip: 'text-emerald-700 dark:text-emerald-400',
            note: 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40',
            border: 'border-emerald-600/30',
        },
        context: {
            icon: WarningIcon,
            header: 'bg-amber-500 text-amber-950 dark:bg-amber-600 dark:text-white',
            badge: 'bg-amber-500 text-amber-950 dark:bg-amber-400',
            tip: 'text-amber-700 dark:text-amber-400',
            note: 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40',
            border: 'border-amber-500/30',
        },
        dont: {
            icon: XCircleIcon,
            header: 'bg-rose-600 text-white dark:bg-rose-700',
            badge: 'bg-rose-600 text-white dark:bg-rose-500 dark:text-rose-950',
            tip: 'text-rose-700 dark:text-rose-400',
            note: 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40',
            border: 'border-rose-600/30',
        },
    };
</script>

<script lang="ts">
    import type { Guide } from '#lib/blog.ts';
    import { cn } from '#lib/utils.ts';

    /** Poster-style infographic for a post that declares `guide:` in its front matter. */
    let { guide }: { guide: Guide } = $props();
</script>

<section aria-label={guide.title} class="space-y-6 rounded-2xl border bg-card p-4 shadow-xs sm:p-6">
    <header class="space-y-2 text-center">
        <h2 class="text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">{guide.title}</h2>
        <p class="text-sm text-muted-foreground sm:text-base">{guide.subtitle}</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-3">
        {#each guide.columns as column (column.title)}
            {@const tone = tones[column.tone] ?? tones.context}
            <div class={cn('flex flex-col overflow-hidden rounded-xl border-2', tone.border)}>
                <div class={cn('flex items-center gap-3 px-4 py-3', tone.header)}>
                    <tone.icon weight="fill" class="size-8 shrink-0" />
                    <div>
                        <h3 class="text-lg leading-tight font-extrabold tracking-wide uppercase">{column.title}</h3>
                        <p class="text-sm opacity-90">{column.subtitle}</p>
                    </div>
                </div>

                <ol class="flex-1 divide-y divide-border">
                    {#each column.items as item, index (item.title)}
                        <li class="flex gap-3 p-4">
                            <div class="flex shrink-0 flex-col items-center gap-2">
                                <span class={cn('flex size-7 items-center justify-center rounded-full text-sm font-bold', tone.badge)}>
                                    {index + 1}
                                </span>
                                <span aria-hidden="true" class="text-3xl leading-none">{item.icon}</span>
                            </div>

                            <div class="min-w-0 space-y-1.5 text-sm leading-snug">
                                <h4 class="text-base font-bold">{item.title}</h4>
                                <p class="text-muted-foreground">{item.body}</p>
                                {#if item.emphasis}
                                    <p class="font-semibold">{item.emphasis}</p>
                                {/if}

                                {#if item.points && item.points.length > 0}
                                    <div>
                                        {#if item.pointsLabel}
                                            <p class="font-semibold">{item.pointsLabel}</p>
                                        {/if}
                                        <ul
                                            class={cn(
                                                'grid list-disc gap-x-5 pl-4 text-muted-foreground',
                                                item.points.every((point) => point.length <= 18) && 'grid-cols-2',
                                            )}
                                        >
                                            {#each item.points as point (point)}
                                                <li>{point}</li>
                                            {/each}
                                        </ul>
                                    </div>
                                {/if}

                                {#if item.note}
                                    <div class={cn('rounded-md border p-2.5', tone.note)}>
                                        <p class="font-semibold">{item.note.label}</p>
                                        <p class="mt-0.5 text-muted-foreground">{item.note.text}</p>
                                    </div>
                                {/if}

                                {#if item.tip}
                                    <p class={cn('font-semibold italic', tone.tip)}>{item.tip}</p>
                                {/if}
                            </div>
                        </li>
                    {/each}
                </ol>
            </div>
        {/each}
    </div>

    {#if guide.mentalModel.length > 0}
        <div class="overflow-hidden rounded-xl border">
            <h3 class="bg-foreground px-4 py-2 text-center text-sm font-bold tracking-widest text-background uppercase">The mental model</h3>
            <ul class="grid divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
                {#each guide.mentalModel as point (point.text)}
                    <li class="flex items-center gap-3 p-3 text-sm leading-snug">
                        <span aria-hidden="true" class="shrink-0 text-2xl">{point.icon}</span>
                        {point.text}
                    </li>
                {/each}
            </ul>
        </div>
    {/if}

    <p class="text-center text-sm font-bold tracking-widest uppercase sm:text-base">{guide.motto}</p>
</section>
