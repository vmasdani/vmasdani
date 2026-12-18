<script lang="ts">
    import { donutSegments } from '#lib/portfolio/charts.ts';

    interface Props {
        entries: { label: string; value: number }[];
        /** Formats values in the legend and the centre. */
        format?: (value: number) => string;
        centerLabel?: string;
        ariaLabel: string;
    }

    /** Donut chart with legend: the accent first, then fixed hues that stay distinct in every theme. */
    let { entries, format = (v) => String(v), centerLabel = 'Total', ariaLabel }: Props = $props();

    const SIZE = 160;
    const COLORS = [
        'var(--primary)',
        'oklch(0.78 0.15 75)',
        'oklch(0.66 0.2 20)',
        'oklch(0.62 0.18 295)',
        'oklch(0.72 0.12 190)',
        'var(--muted-foreground)',
    ];
    const segments = $derived(donutSegments(entries, { size: SIZE, thickness: 26 }));
    const total = $derived(segments.reduce((n, s) => n + s.value, 0));
    let hover = $state<number | null>(null);
    const focused = $derived(hover === null ? null : segments[hover]);
</script>

<div class="flex flex-wrap items-center gap-6">
    <svg viewBox="0 0 {SIZE} {SIZE}" class="size-40 shrink-0" role="img" aria-label={ariaLabel}>
        {#if segments.length === 0}
            <circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2 - 13} fill="none" stroke="var(--muted)" stroke-width="26" />
        {/if}
        {#each segments as segment, index (segment.label)}
            <path
                d={segment.path}
                fill={COLORS[index % COLORS.length]}
                stroke="var(--card)"
                stroke-width="2"
                class="transition-opacity"
                opacity={hover === null || hover === index ? 1 : 0.35}
                role="presentation"
                onmouseenter={() => (hover = index)}
                onmouseleave={() => (hover = null)}
            />
        {/each}
        <text x="50%" y="46%" text-anchor="middle" class="fill-muted-foreground text-[10px]">{focused?.label ?? centerLabel}</text>
        <text x="50%" y="58%" text-anchor="middle" class="fill-foreground text-[15px] font-semibold">{format(focused?.value ?? total)}</text>
    </svg>

    <ul class="min-w-40 flex-1 space-y-1.5 text-sm">
        {#each segments as segment, index (segment.label)}
            <li class="flex items-center gap-2" onmouseenter={() => (hover = index)} onmouseleave={() => (hover = null)}>
                <span class="size-3 shrink-0 rounded-full" style="background: {COLORS[index % COLORS.length]}"></span>
                <span class="flex-1 truncate">{segment.label}</span>
                <span class="text-muted-foreground tabular-nums">{format(segment.value)}</span>
                <span class="w-10 text-right text-xs text-muted-foreground tabular-nums">{Math.round(segment.fraction * 100)}%</span>
            </li>
        {/each}
    </ul>
</div>
