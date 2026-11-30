<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLTextareaAttributes } from 'svelte/elements';

    let { class: className, value = $bindable(), ref = $bindable(null), ...rest }: HTMLTextareaAttributes & { ref?: HTMLTextAreaElement | null } = $props();
</script>

<textarea
    bind:this={ref}
    bind:value
    data-slot="textarea"
    class={cn(
        'flex min-h-24 w-full min-w-0 rounded-none border border-input bg-transparent px-2.5 py-2 text-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 md:text-xs dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
        className,
    )}
    {...rest}
></textarea>
