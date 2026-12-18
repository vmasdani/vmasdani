<script lang="ts">
    import { page } from '$app/state';
    import {
        Sidebar,
        SidebarContent,
        SidebarFooter,
        SidebarGroup,
        SidebarGroupLabel,
        SidebarHeader,
        SidebarMenu,
        SidebarMenuButton,
        SidebarMenuItem,
        SidebarRail,
        SidebarSeparator,
    } from '#lib/components/ui/sidebar/index.ts';
    import { demoPath, portfolioDemos } from '#lib/portfolio.ts';
    import { social } from '#lib/site.ts';
    import { toolCategories, toolPath, tools } from '#lib/tools.ts';
    import { BookOpenTextIcon, BriefcaseIcon, HouseIcon, WrenchIcon } from 'phosphor-svelte';

    let { variant = 'sidebar' }: { variant?: 'sidebar' | 'floating' | 'inset' } = $props();

    const blogNav = [
        { title: 'Home', href: '/', icon: HouseIcon },
        { title: 'Blog', href: '/blog', icon: BookOpenTextIcon },
    ];

    const path = $derived(page.url.pathname.replace(/\/$/, '') || '/');

    function matches(current: string, href: string): boolean {
        if (href === '/') {
            return current === '/' || current.startsWith('/blog/');
        }

        return current === href || current.startsWith(`${href}/`);
    }

    const groups = toolCategories
        .map((category) => ({ ...category, tools: tools.filter((tool) => tool.category === category.id) }))
        .filter((category) => category.tools.length > 0);
</script>

<Sidebar collapsible="icon" {variant}>
    <SidebarHeader>
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton size="lg" href="/">
                    <span
                        class="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
                    >
                        v
                    </span>
                    <span class="grid flex-1 text-left text-sm leading-tight">
                        <span class="truncate font-semibold">Valian Masdani</span>
                        <span class="truncate text-xs text-muted-foreground">Portfolio, blog &amp; utilities</span>
                    </span>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
    </SidebarHeader>

    <SidebarContent>
        <SidebarGroup>
            <SidebarGroupLabel>Blog</SidebarGroupLabel>
            <SidebarMenu>
                {#each blogNav as item (item.href)}
                    <SidebarMenuItem>
                        <SidebarMenuButton href={item.href} isActive={matches(path, item.href)} tooltip={item.title}>
                            <item.icon />
                            <span>{item.title}</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                {/each}
            </SidebarMenu>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
            <SidebarGroupLabel>Portfolio</SidebarGroupLabel>
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton href="/portfolio" isActive={path === '/portfolio'} tooltip="All projects">
                        <BriefcaseIcon />
                        <span>All projects</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
                {#each portfolioDemos as demo (demo.slug)}
                    <SidebarMenuItem>
                        <SidebarMenuButton href={demoPath(demo.slug)} isActive={matches(path, demoPath(demo.slug))} tooltip={demo.title}>
                            <demo.icon />
                            <span>{demo.title}</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                {/each}
            </SidebarMenu>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
            <SidebarGroupLabel>Utilities</SidebarGroupLabel>
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton href="/tools" isActive={path === '/tools'} tooltip="All tools">
                        <WrenchIcon />
                        <span>All tools</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarGroup>

        {#each groups as category (category.id)}
            <SidebarGroup>
                <SidebarGroupLabel>{category.label}</SidebarGroupLabel>
                <SidebarMenu>
                    {#each category.tools as tool (tool.slug)}
                        <SidebarMenuItem>
                            <SidebarMenuButton href={toolPath(tool.slug)} isActive={matches(path, toolPath(tool.slug))} tooltip={tool.title}>
                                <tool.icon />
                                <span>{tool.title}</span>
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
                <div class="flex items-center gap-1 px-2 py-1.5">
                    {#each social as item (item.title)}
                        <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={item.title}
                            class="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                        >
                            <item.icon class="size-4" />
                        </a>
                    {/each}
                </div>
            </SidebarMenuItem>
        </SidebarMenu>
    </SidebarFooter>

    <SidebarRail />
</Sidebar>
