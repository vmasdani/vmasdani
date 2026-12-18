<script lang="ts">
    import { cn } from '#lib/utils.ts';

    interface Props {
        label: string;
        value: string;
        hint?: string;
        tone?: 'default' | 'primary' | 'good' | 'bad';
        class?: string;
    }

    /** Small KPI tile used by the portfolio demos. */
    let { label, value, hint, tone = 'default', class: className }: Props = $props();
</script>

<div class={cn('rounded-2xl border bg-card p-4', className)}>
    <p class="text-xs text-muted-foreground">{label}</p>
    <p
        class={cn(
            'mt-1 text-xl font-semibold tabular-nums',
            tone === 'primary' && 'text-primary',
            tone === 'good' && 'text-emerald-600 dark:text-emerald-400',
            tone === 'bad' && 'text-destructive',
        )}
    >
        {value}
    </p>
    {#if hint}
        <p class="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    {/if}
</div>
