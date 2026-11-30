<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLElement> = $props();
</script>

<caption data-slot="table-caption" class={cn('mt-4 text-xs text-muted-foreground', className)} {...rest}>
    {@render children?.()}
</caption>
