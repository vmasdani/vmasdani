<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

    let { class: className, align = 'start', sideOffset = 4, ...rest }: DropdownMenuPrimitive.ContentProps = $props();
</script>

<DropdownMenuPrimitive.Portal>
    <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        {align}
        {sideOffset}
        class={cn(
            'z-50 max-h-(--bits-dropdown-menu-content-available-height) min-w-32 origin-(--bits-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-none bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:overflow-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
            className,
        )}
        {...rest}
    />
</DropdownMenuPrimitive.Portal>
