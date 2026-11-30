<script lang="ts">
    import { TooltipProvider } from '#lib/components/ui/tooltip/index.ts';
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';
    import { setSidebar, SIDEBAR_KEYBOARD_SHORTCUT, SIDEBAR_WIDTH, SIDEBAR_WIDTH_ICON } from './context.svelte.ts';

    let { class: className, style = '', children, ...rest }: HTMLAttributes<HTMLDivElement> = $props();

    const sidebar = setSidebar();

    function onkeydown(event: KeyboardEvent) {
        if (event.key === SIDEBAR_KEYBOARD_SHORTCUT && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            sidebar.toggle();
        }
    }
</script>

<svelte:window {onkeydown} />

<TooltipProvider delayDuration={0}>
    <div
        data-slot="sidebar-wrapper"
        style="--sidebar-width: {SIDEBAR_WIDTH}; --sidebar-width-icon: {SIDEBAR_WIDTH_ICON}; {style}"
        class={cn('group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar', className)}
        {...rest}
    >
        {@render children?.()}
    </div>
</TooltipProvider>
