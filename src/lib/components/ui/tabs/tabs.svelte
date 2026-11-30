<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import { Tabs as TabsPrimitive } from 'bits-ui';

    let { class: className, value = $bindable(''), ref = $bindable(null), ...rest }: TabsPrimitive.RootProps = $props();
</script>

<TabsPrimitive.Root bind:ref bind:value data-slot="tabs" class={cn('group/tabs flex gap-2 data-horizontal:flex-col', className)} {...rest} />
