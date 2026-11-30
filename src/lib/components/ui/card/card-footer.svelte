<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="card-footer" class={cn('flex items-center rounded-none border-t p-(--card-spacing)', className)} {...rest}>
    {@render children?.()}
</div>
