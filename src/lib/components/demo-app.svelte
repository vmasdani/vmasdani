<script lang="ts">
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import CommandPalette, { type PaletteGroup } from '#lib/components/command-palette.svelte';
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
    import { ArrowCounterClockwiseIcon, ArrowLeftIcon, CaretRightIcon, MagnifyingGlassIcon, MoonIcon, SunIcon } from 'phosphor-svelte';
    import { onMount, type Snippet } from 'svelte';

    interface Props {
        slug: string;
        /** Clears the demo's saved data back to the sample data. */
        onreset: () => void;
        /** Extra controls in the top bar (e.g. simulation speed). */
        actions?: Snippet;
        /** Records for the ⌘K palette (projects, jobs, users…), built when it opens. */
        commands?: () => PaletteGroup[];
        /** Trail after the section in the header, e.g. the selected record. */
        crumb?: string;
        children: Snippet;
    }

    /**
     * Full-screen shell of a portfolio demo app: its own sidebar listing the
     * demo's sections (from the registry), its own light/dark switch (dark by
     * default), accent colour and the rounded "app" theme. Replaces the site
     * shell, which lives in (site)/+layout.svelte.
     */
    let { slug, onreset, actions, commands, crumb, children }: Props = $props();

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

    let paletteOpen = $state(false);
    const paletteGroups = $derived.by((): PaletteGroup[] => {
        if (!paletteOpen) {
            return [];
        }

        return [
            {
                heading: 'Pages',
                items: demo.sections.map((item) => ({
                    id: item.slug || 'home',
                    label: item.title,
                    hint: item.group,
                    icon: item.icon,
                    onselect: () => goto(demoPath(demo.slug, item.slug)),
                })),
            },
            ...(commands?.() ?? []),
            {
                heading: 'Actions',
                items: [
                    {
                        id: 'theme',
                        label: demoAppearance.current === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
                        icon: demoAppearance.current === 'dark' ? SunIcon : MoonIcon,
                        onselect: () => demoAppearance.toggle(),
                    },
                    { id: 'reset', label: 'Reset demo data', icon: ArrowCounterClockwiseIcon, onselect: reset },
                    { id: 'all', label: 'All projects', icon: ArrowLeftIcon, onselect: () => goto('/portfolio') },
                ],
            },
            {
                heading: 'Other demos',
                items: portfolioDemos
                    .filter((other) => other.slug !== demo.slug)
                    .map((other) => ({
                        id: other.slug,
                        label: other.title,
                        hint: other.tagline,
                        icon: other.icon,
                        onselect: () => (window.location.href = demoPath(other.slug)),
                    })),
            },
        ];
    });

    function onkeydown(event: KeyboardEvent) {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            paletteOpen = !paletteOpen;
        }
    }

    function reset() {
        if (confirm('Reset this demo? Your changes, saved only in this browser, will be replaced by the sample data.')) {
            onreset();
        }
    }
</script>

<Seo title="{section.title} · {demo.title}" description={demo.description} />

<svelte:window {onkeydown} />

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

        <SidebarInset class="min-w-0">
            <header
                class="sticky top-0 z-40 flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur lg:px-6"
            >
                <SidebarTrigger class="-ml-1" />
                <Separator orientation="vertical" class="mx-2 data-[orientation=vertical]:h-4" />
                <nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-1.5 text-sm">
                    <a href={demoPath(demo.slug)} class="hidden shrink-0 text-muted-foreground hover:text-foreground lg:inline">{demo.title}</a>
                    {#if section.group}
                        <CaretRightIcon class="hidden size-3 shrink-0 text-muted-foreground lg:inline" />
                        <span class="hidden shrink-0 text-muted-foreground lg:inline">{section.group}</span>
                    {/if}
                    <CaretRightIcon class="hidden size-3 shrink-0 text-muted-foreground lg:inline" />
                    <h1 class="shrink-0 truncate text-base font-semibold">{section.title}</h1>
                    {#if crumb}
                        <CaretRightIcon class="size-3 shrink-0 text-muted-foreground" />
                        <span class="truncate text-muted-foreground">{crumb}</span>
                    {/if}
                </nav>
                <Badge variant="outline" class="ml-1 hidden 2xl:inline-flex">Runs in your browser · fake data</Badge>
                <div class="ml-auto flex items-center gap-2">
                    <button
                        type="button"
                        onclick={() => (paletteOpen = true)}
                        class="flex h-8 items-center gap-2 rounded-xl border bg-muted/40 px-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label="Search (Ctrl+K)"
                    >
                        <MagnifyingGlassIcon class="size-4" />
                        <span class="hidden md:inline">Search…</span>
                        <kbd class="hidden rounded border bg-background px-1 font-mono text-[10px] md:inline">⌘K</kbd>
                    </button>
                    {@render actions?.()}
                </div>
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

<CommandPalette bind:open={paletteOpen} groups={paletteGroups} />
