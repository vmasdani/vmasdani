<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import { Tooltip as TooltipPrimitive } from 'bits-ui';

    let { class: className, sideOffset = 0, children, ...rest }: TooltipPrimitive.ContentProps = $props();
</script>

<TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
        data-slot="tooltip-content"
        {sideOffset}
        class={cn(
            'z-50 inline-flex w-fit max-w-xs origin-(--bits-tooltip-content-transform-origin) items-center gap-1.5 rounded-none bg-foreground px-3 py-1.5 text-xs text-background data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
            className,
        )}
        {...rest}
    >
        {@render children?.()}
        <TooltipPrimitive.Arrow class="z-50 text-foreground" />
    </TooltipPrimitive.Content>
</TooltipPrimitive.Portal>
