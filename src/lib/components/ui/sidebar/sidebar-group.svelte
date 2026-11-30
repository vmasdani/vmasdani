<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="sidebar-group" data-sidebar="group" class={cn('relative flex w-full min-w-0 flex-col p-2', className)} {...rest}>
    {@render children?.()}
</div>
