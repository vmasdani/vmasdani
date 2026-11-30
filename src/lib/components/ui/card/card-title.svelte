<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="card-title" class={cn('font-heading text-sm font-medium group-data-[size=sm]/card:text-sm', className)} {...rest}>
    {@render children?.()}
</div>
