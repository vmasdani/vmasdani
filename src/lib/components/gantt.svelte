<script lang="ts" module>
    import type { DeptStatus } from '#lib/portfolio/epc.ts';

    export interface GanttBar {
        start: string;
        end: string;
        /** 0..1, drawn as the filled part of the bar. */
        progress: number;
        status: DeptStatus;
        title: string;
    }

    export interface GanttRow {
        id: string;
        label: string;
        sublabel?: string;
        /** 0 = job summary row, 1 = department row. */
        level: 0 | 1;
        bars: GanttBar[];
        /** Dashed baseline marker (e.g. committed delivery date). */
        marker?: string;
    }
</script>

<script lang="ts">
    import { ganttBar, ganttMarker, weeklyTicks, type DateRange } from '#lib/portfolio/charts.ts';
    import { cn } from '#lib/utils.ts';

    interface Props {
        rows: GanttRow[];
        range: DateRange;
        today: string;
        onrowclick?: (row: GanttRow) => void;
    }

    /** Horizontal timeline: label column, weekly grid, status-coloured bars with progress fill and a today line. */
    let { rows, range, today, onrowclick }: Props = $props();

    const ticks = $derived(weeklyTicks(range));
    const todayAt = $derived(ganttMarker(today, range));
    const tone: Record<DeptStatus, string> = {
        done: 'bg-primary',
        'in-progress': 'bg-primary/35',
        'at-risk': 'bg-amber-500/40',
        late: 'bg-destructive/40',
        'not-started': 'bg-muted-foreground/20',
    };
    const fill: Record<DeptStatus, string> = {
        done: 'bg-primary',
        'in-progress': 'bg-primary',
        'at-risk': 'bg-amber-500',
        late: 'bg-destructive',
        'not-started': 'bg-muted-foreground/40',
    };
    const short = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
</script>

<div class="overflow-x-auto">
    <div class="min-w-[56rem]">
        <div class="grid grid-cols-[15rem_1fr] border-b text-xs text-muted-foreground">
            <div class="px-3 py-2 font-medium">Job / department</div>
            <div class="relative h-8">
                {#each ticks as tick (tick)}
                    {@const at = ganttMarker(tick, range)}
                    {#if at !== null}
                        <span class="absolute top-2 -translate-x-1/2 whitespace-nowrap" style="left: {at}%">{short(tick)}</span>
                    {/if}
                {/each}
            </div>
        </div>

        {#each rows as row (row.id)}
            <div class={cn('grid grid-cols-[15rem_1fr] border-b last:border-b-0', row.level === 0 && 'bg-muted/30')}>
                <button
                    type="button"
                    class={cn(
                        'truncate px-3 text-left',
                        row.level === 0 ? 'py-2 font-medium' : 'py-1.5 pl-7 text-xs text-muted-foreground',
                        onrowclick && 'hover:text-primary',
                    )}
                    onclick={() => onrowclick?.(row)}
                    title={row.label}
                >
                    {row.label}
                    {#if row.sublabel}<span class="block truncate text-[11px] font-normal text-muted-foreground">{row.sublabel}</span>{/if}
                </button>
                <div class="relative">
                    {#each ticks as tick (tick)}
                        {@const at = ganttMarker(tick, range)}
                        {#if at !== null}<span class="absolute inset-y-0 w-px bg-border" style="left: {at}%"></span>{/if}
                    {/each}
                    {#if row.marker}
                        {@const at = ganttMarker(row.marker, range)}
                        {#if at !== null}<span
                                class="absolute inset-y-1 border-l-2 border-dashed border-foreground/40"
                                style="left: {at}%"
                                title="Delivery {row.marker}"
                            ></span>{/if}
                    {/if}
                    {#each row.bars as bar (bar.start + bar.title)}
                        {@const pos = ganttBar(bar.start, bar.end, range)}
                        {#if pos.width > 0}
                            <div
                                class={cn('absolute overflow-hidden rounded-full', tone[bar.status], row.level === 0 ? 'top-2.5 h-4' : 'top-1.5 h-3')}
                                style="left: {pos.left}%; width: max({pos.width}%, 4px)"
                                title="{bar.title}: {short(bar.start)} – {short(bar.end)} · {Math.round(bar.progress * 100)}%"
                            >
                                <div class={cn('h-full rounded-full', fill[bar.status])} style="width: {bar.progress * 100}%"></div>
                            </div>
                        {/if}
                    {/each}
                    {#if todayAt !== null}<span class="absolute inset-y-0 w-0.5 bg-destructive/70" style="left: {todayAt}%"></span>{/if}
                </div>
            </div>
        {/each}
    </div>
</div>
