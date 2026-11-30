<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="alert-action" class={cn('absolute top-[calc(--spacing(1.25))] right-[calc(--spacing(1.25))]', className)} {...rest}>
    {@render children?.()}
</div>
