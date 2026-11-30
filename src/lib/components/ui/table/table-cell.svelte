<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLTdAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLTdAttributes = $props();
</script>

<td data-slot="table-cell" class={cn('p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0', className)} {...rest}>
    {@render children?.()}
</td>
