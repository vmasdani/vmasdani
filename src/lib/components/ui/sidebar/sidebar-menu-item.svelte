<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLLiAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLLiAttributes = $props();
</script>

<li data-slot="sidebar-menu-item" data-sidebar="menu-item" class={cn('group/menu-item relative', className)} {...rest}>
    {@render children?.()}
</li>
