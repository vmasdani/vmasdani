<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

    let { class: className, ...rest }: DropdownMenuPrimitive.SeparatorProps = $props();
</script>

<DropdownMenuPrimitive.Separator data-slot="dropdown-menu-separator" class={cn('-mx-1 my-1 h-px bg-border', className)} {...rest} />
