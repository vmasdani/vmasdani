<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLThAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLThAttributes = $props();
</script>

<th data-slot="table-head" class={cn('h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0', className)} {...rest}>
    {@render children?.()}
</th>
