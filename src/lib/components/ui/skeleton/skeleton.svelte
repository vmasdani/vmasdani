<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="skeleton" class={cn('animate-pulse rounded-none bg-muted', className)} {...rest}>
    {@render children?.()}
</div>
