<script lang="ts">
    import { page } from '$app/state';
    import Seo from '#lib/components/seo.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Separator } from '#lib/components/ui/separator/index.ts';
    import {
        Sidebar,
        SidebarContent,
        SidebarFooter,
        SidebarGroup,
        SidebarGroupLabel,
        SidebarHeader,
        SidebarInset,
        SidebarMenu,
        SidebarMenuButton,
        SidebarMenuItem,
        SidebarProvider,
        SidebarRail,
        SidebarTrigger,
    } from '#lib/components/ui/sidebar/index.ts';
    import { demoPath, portfolioDemos, sectionForPath } from '#lib/portfolio.ts';
    import { demoAppearance } from '#lib/portfolio/demo-appearance.svelte.ts';
    import { ArrowCounterClockwiseIcon, ArrowLeftIcon, MoonIcon, SunIcon } from 'phosphor-svelte';
    import { onMount, type Snippet } from 'svelte';

    interface Props {
        slug: string;
        /** Clears the demo's saved data back to the sample data. */
        onreset: () => void;
        /** Extra controls in the top bar (e.g. simulation speed). */
        actions?: Snippet;
        children: Snippet;
    }

    /**
     * Full-screen shell of a portfolio demo app: its own sidebar listing the
     * demo's sections (from the registry), its own light/dark switch (dark by
     * default), accent colour and the rounded "app" theme. Replaces the site
     * shell, which lives in (site)/+layout.svelte.
     */
    let { slug, onreset, actions, children }: Props = $props();

    const demo = $derived(portfolioDemos.find((entry) => entry.slug === slug)!);
    const path = $derived(page.url.pathname.replace(/\/$/, ''));
    const section = $derived(sectionForPath(demo, path) ?? demo.sections[0]);
    const groups = $derived(
        demo.sections.reduce<{ label: string; items: typeof demo.sections }[]>((acc, item) => {
            const label = item.group ?? 'Menu';
            const last = acc[acc.length - 1];

            if (last?.label === label) {
                last.items.push(item);
            } else {
                acc.push({ label, items: [item] });
            }

            return acc;
        }, []),
    );

    // The body renders only in the browser: its state comes from localStorage,
    // the clock and random seeds, which would not match the prerendered HTML.
    let mounted = $state(false);

    onMount(() => {
        mounted = true;

        return demoAppearance.enter(demo.accent);
    });

    function reset() {
        if (confirm('Reset this demo? Your changes, saved only in this browser, will be replaced by the sample data.')) {
            onreset();
        }
    }
</script>

<Seo title="{section.title} · {demo.title}" description={demo.description} />

<div data-theme="app" data-accent={demo.accent} class="contents">
    <SidebarProvider style="--sidebar-width: calc(var(--spacing) * 60); --header-height: calc(var(--spacing) * 14);">
        <Sidebar collapsible="icon" variant="floating">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" href={demoPath(demo.slug)}>
                            <span class="flex aspect-square size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                <demo.icon class="size-4" />
                            </span>
                            <span class="grid flex-1 text-left text-sm leading-tight">
                                <span class="truncate font-semibold">{demo.title}</span>
                                <span class="truncate text-xs text-muted-foreground">Portfolio demo</span>
                            </span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {#each groups as group (group.label)}
                    <SidebarGroup>
                        <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                        <SidebarMenu>
                            {#each group.items as item (item.slug)}
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        href={demoPath(demo.slug, item.slug)}
                                        isActive={item.slug === section.slug}
                                        tooltip={item.title}
                                    >
                                        <item.icon />
                                        <span>{item.title}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            {/each}
                        </SidebarMenu>
                    </SidebarGroup>
                {/each}
            </SidebarContent>

            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            onclick={() => demoAppearance.toggle()}
                            tooltip={demoAppearance.current === 'dark' ? 'Light mode' : 'Dark mode'}
                        >
                            {#if demoAppearance.current === 'dark'}<SunIcon />{:else}<MoonIcon />{/if}
                            <span>{demoAppearance.current === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton onclick={reset} tooltip="Reset demo">
                            <ArrowCounterClockwiseIcon />
                            <span>Reset demo</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton href="/portfolio" tooltip="All projects">
                            <ArrowLeftIcon />
                            <span>All projects</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>

        <SidebarInset>
            <header
                class="sticky top-0 z-40 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur lg:px-6"
            >
                <SidebarTrigger class="-ml-1" />
                <Separator orientation="vertical" class="mx-2 data-[orientation=vertical]:h-4" />
                <h1 class="truncate text-base font-semibold">{section.title}</h1>
                <Badge variant="outline" class="ml-1 hidden md:inline-flex">Runs in your browser · fake data</Badge>
                <div class="ml-auto flex items-center gap-2">{@render actions?.()}</div>
            </header>

            <div class="flex-1 space-y-6 p-4 lg:p-6">
                {#if mounted}
                    {@render children()}
                {:else}
                    <div class="flex h-64 items-center justify-center rounded-2xl border border-dashed text-sm text-muted-foreground">
                        Loading demo…
                    </div>
                {/if}
            </div>
        </SidebarInset>
    </SidebarProvider>
</div>
