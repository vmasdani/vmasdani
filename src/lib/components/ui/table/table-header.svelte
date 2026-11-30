<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLTableSectionElement> = $props();
</script>

<thead data-slot="table-header" class={cn('[&_tr]:border-b', className)} {...rest}>
    {@render children?.()}
</thead>
