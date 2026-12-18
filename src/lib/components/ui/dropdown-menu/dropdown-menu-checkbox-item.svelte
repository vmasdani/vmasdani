<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
    import { CheckIcon } from 'phosphor-svelte';
    import type { Snippet } from 'svelte';

    let {
        class: className,
        checked = $bindable(false),
        children: childrenProp,
        ...rest
    }: Omit<DropdownMenuPrimitive.CheckboxItemProps, 'children'> & { children?: Snippet } = $props();
</script>

<DropdownMenuPrimitive.CheckboxItem
    data-slot="dropdown-menu-checkbox-item"
    bind:checked
    class={cn(
        "relative flex cursor-default items-center gap-2 rounded-none py-2 pr-2 pl-8 text-xs outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
    )}
    {...rest}
>
    {#snippet children({ checked })}
        <span class="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
            {#if checked}<CheckIcon class="size-3.5" />{/if}
        </span>
        {@render childrenProp?.()}
    {/snippet}
</DropdownMenuPrimitive.CheckboxItem>
