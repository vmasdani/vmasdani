<script lang="ts" module>
    import { cva, type VariantProps } from 'class-variance-authority';

    export const sidebarMenuButtonVariants = cva(
        'peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-none p-2 text-left text-xs ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-accent data-open:hover:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate',
        {
            variants: {
                variant: {
                    default: 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                    outline:
                        'bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]',
                },
                size: {
                    default: 'h-8 text-xs',
                    sm: 'h-7 text-xs',
                    lg: 'h-12 text-xs group-data-[collapsible=icon]:p-0!',
                },
            },
            defaultVariants: { variant: 'default', size: 'default' },
        },
    );

    type Variants = VariantProps<typeof sidebarMenuButtonVariants>;
</script>

<script lang="ts">
    import { Tooltip, TooltipContent, TooltipTrigger } from '#lib/components/ui/tooltip/index.ts';
    import { cn } from '#lib/utils.ts';
    import type { Snippet } from 'svelte';
    import { useSidebar } from './context.svelte.ts';

    interface Props {
        /** Renders a link; the React version used `asChild` + <Link>. */
        href?: string;
        /** Link target; '_blank' also sets rel="noopener noreferrer". */
        target?: '_blank';
        isActive?: boolean;
        variant?: NonNullable<Variants['variant']>;
        size?: NonNullable<Variants['size']>;
        /** Shown to the right of the button while the sidebar is collapsed to icons. */
        tooltip?: string;
        class?: string;
        /** Click handler for the <button> form. */
        onclick?: () => void;
        children?: Snippet;
    }

    let { href, target, isActive = false, variant = 'default', size = 'default', tooltip, class: className, onclick, children }: Props = $props();

    const sidebar = useSidebar();
    const classes = $derived(cn(sidebarMenuButtonVariants({ variant, size }), className));
</script>

{#snippet button(props: Record<string, unknown>)}
    {#if href}
        <a {...props} {href} {target} rel={target === '_blank' ? 'noopener noreferrer' : undefined} data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size={size} data-active={isActive} class={classes}>
            {@render children?.()}
        </a>
    {:else}
        <button {...props} type="button" {onclick} data-slot="sidebar-menu-button" data-sidebar="menu-button" data-size={size} data-active={isActive} class={classes}>
            {@render children?.()}
        </button>
    {/if}
{/snippet}

{#if tooltip}
    <Tooltip>
        <TooltipTrigger>
            {#snippet child({ props })}
                {@render button(props)}
            {/snippet}
        </TooltipTrigger>
        {#if sidebar.state === 'collapsed' && !sidebar.isMobile}
            <TooltipContent side="right" align="center">{tooltip}</TooltipContent>
        {/if}
    </Tooltip>
{:else}
    {@render button({})}
{/if}
