<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import { Tabs as TabsPrimitive } from 'bits-ui';

    let { class: className, ...rest }: TabsPrimitive.ContentProps = $props();
</script>

<TabsPrimitive.Content data-slot="tabs-content" class={cn('flex-1 text-xs/relaxed outline-none', className)} {...rest} />
