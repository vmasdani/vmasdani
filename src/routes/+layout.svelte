<script lang="ts">
    import '../app.css';
    import { page } from '$app/state';
    import AppearanceDropdown from '#lib/components/appearance-dropdown.svelte';
    import SiteSidebar from '#lib/components/site-sidebar.svelte';
    import { Separator } from '#lib/components/ui/separator/index.ts';
    import { SidebarInset, SidebarProvider, SidebarTrigger } from '#lib/components/ui/sidebar/index.ts';
    import { demoForPath } from '#lib/portfolio.ts';
    import { isDemoPath } from '#lib/portfolio/demo-theme.ts';
    import { toolForPath } from '#lib/tools.ts';
    import { cn } from '#lib/utils.ts';

    let { children } = $props();

    /**
     * The site shell (inset sidebar + header) lives here so it stays mounted
     * across navigations. Pages opt into the wider column with `wide: true`
     * in their load data.
     */
    const wide = $derived(page.data.wide === true);

    function currentTitle(pathname: string): string {
        const path = pathname.replace(/\/$/, '');

        if (path === '') {
            return 'Home';
        }

        if (path.startsWith('/blog/')) {
            return 'Article';
        }

        const demo = demoForPath(path);

        if (demo) {
            return demo.title;
        }

        const tool = toolForPath(path);

        if (tool) {
            return tool.title;
        }

        return ({ '/blog': 'Blog', '/tools': 'Utilities', '/portfolio': 'Portfolio' } as Record<string, string>)[path] ?? 'vmasdani';
    }
</script>

<SidebarProvider style="--sidebar-width: calc(var(--spacing) * 64); --header-height: calc(var(--spacing) * 14);">
    <SiteSidebar variant="inset" />
    <SidebarInset>
        <header
            class="sticky top-0 z-40 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background/80 backdrop-blur transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)"
        >
            <div class="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
                <SidebarTrigger class="-ml-1" />
                <Separator orientation="vertical" class="mx-2 data-[orientation=vertical]:h-4" />
                <h1 class="text-base font-medium">{currentTitle(page.url.pathname)}</h1>
                <!-- Demos have their own light/dark toggle (dark by default), so the site switch is hidden there. -->
                <div class="ml-auto">
                    {#if !isDemoPath(page.url.pathname)}
                        <AppearanceDropdown />
                    {/if}
                </div>
            </div>
        </header>

        <div class="flex flex-1 justify-center px-4 py-6 sm:px-6 lg:px-8">
            <div class={cn('w-full', wide ? 'max-w-5xl' : 'max-w-3xl')}>{@render children()}</div>
        </div>
    </SidebarInset>
</SidebarProvider>
