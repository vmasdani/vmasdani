<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="card-description" class={cn('text-xs/relaxed text-muted-foreground', className)} {...rest}>
    {@render children?.()}
</div>
