<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="dropdown-menu-label" class={cn('px-2 py-1.5 text-xs font-medium text-muted-foreground', className)} {...rest}>
    {@render children?.()}
</div>
