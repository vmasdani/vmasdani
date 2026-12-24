<script lang="ts">
    import DemoCards from '#lib/components/demo-cards.svelte';
    import FeaturedProject from '#lib/components/featured-project.svelte';
    import Seo from '#lib/components/seo.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { demoPath, featuredProjects, portfolioDemos, portfolioProjects, projectCategories, type ProjectCategory } from '#lib/portfolio.ts';
    import { ArrowSquareOutIcon, LockSimpleIcon, PlayIcon } from 'phosphor-svelte';

    let category = $state<ProjectCategory | 'All'>('All');

    const shown = $derived(category === 'All' ? portfolioProjects : portfolioProjects.filter((project) => project.category === category));
    const demoTitle = (slug: string) => portfolioDemos.find((demo) => demo.slug === slug)?.title ?? slug;
</script>

<Seo
    title="Portfolio"
    description="Valian Masdani's work: ERP, construction project control, IoT, practical point of sale and payment gateways, with interactive demos that run entirely in your browser."
    jsonLd={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Portfolio',
        description: 'ERP, IoT, POS and payment systems, with browser-only interactive demos.',
    }}
/>

<div class="space-y-10">
    <div class="space-y-3">
        <h1 class="text-3xl font-semibold tracking-tight">Portfolio</h1>
        <p class="text-muted-foreground">
            Business software that runs real operations: ERP, project control, IoT, point of sale and payments. Some of these projects are under NDA,
            so the demos below are rebuilt from scratch with fake data to show how they work. Each one runs entirely in your browser and saves only to
            your own localStorage. <a href="/blog/portfolio" class="text-primary underline-offset-4 hover:underline">Why it's built this way</a>.
        </p>
    </div>

    <section class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight">Interactive demos</h2>
        <DemoCards />
    </section>

    <section class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight">Featured</h2>
        <div class="grid gap-4 lg:grid-cols-2">
            {#each featuredProjects as project (project.title)}
                <FeaturedProject {project} />
            {/each}
        </div>
    </section>

    <section class="space-y-4">
        <h2 class="text-xl font-semibold tracking-tight">Projects</h2>
        <div class="flex flex-wrap gap-2">
            {#each ['All', ...projectCategories] as name (name)}
                <Button size="sm" variant={category === name ? 'default' : 'outline'} onclick={() => (category = name as ProjectCategory | 'All')}>
                    {name}
                </Button>
            {/each}
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
            {#each shown as project (project.title)}
                <article class="flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-xs">
                    <div class="flex items-start justify-between gap-2">
                        <h3 class="font-semibold">{project.title}</h3>
                        <span class="shrink-0 text-xs text-muted-foreground">{project.year}</span>
                    </div>
                    <p class="text-sm leading-snug text-muted-foreground">{project.summary}</p>
                    <div class="flex flex-wrap gap-1.5">
                        <Badge variant="secondary">{project.category}</Badge>
                        {#if project.nda}
                            <Badge variant="outline"><LockSimpleIcon /> NDA</Badge>
                        {/if}
                        {#each project.stack as tech (tech)}
                            <Badge variant="outline">{tech}</Badge>
                        {/each}
                    </div>
                    <div class="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-xs">
                        {#if project.demo}
                            <a
                                href={demoPath(project.demo)}
                                target="_blank"
                                rel="noopener noreferrer"
                                class="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                                <PlayIcon />
                                {demoTitle(project.demo)} demo
                            </a>
                        {/if}
                        {#each project.repos as repo (repo.href)}
                            <a
                                href={repo.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                class="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                            >
                                <ArrowSquareOutIcon />
                                {repo.label}
                            </a>
                        {/each}
                    </div>
                </article>
            {/each}
        </div>
    </section>
</div>
