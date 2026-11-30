<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="card-content" class={cn('px-(--card-spacing)', className)} {...rest}>
    {@render children?.()}
</div>
