<script lang="ts">
    import DemoCards from '#lib/components/demo-cards.svelte';
    import FeaturedProject from '#lib/components/featured-project.svelte';
    import Seo from '#lib/components/seo.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { featuredProjects } from '#lib/portfolio.ts';
    import { social } from '#lib/site.ts';
    import { ArrowRightIcon } from 'phosphor-svelte';

    let { data } = $props();

    const principles = [
        { emoji: '🪶', label: 'Simpler' },
        { emoji: '⚡', label: 'Faster' },
        { emoji: '💰', label: 'Cheaper' },
        { emoji: '🛡️', label: 'More reliable' },
        { emoji: '💪', label: 'More capable' },
    ];
</script>

<Seo
    title="Portfolio, Blog & Utilities"
    description="Valian Masdani's portfolio (ERP, IoT, POS and payment demos that run in your browser), blog and a growing set of small, no-sign-up utilities that run in your browser: speed test, DNS tools, image and PDF tools, and more."
    jsonLd={{
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Valian Masdani',
        description: 'A blog and a growing set of small, no-sign-up browser utilities.',
        author: { '@type': 'Person', name: 'Valian Masdani' },
    }}
/>

<div class="space-y-10">
    <section class="space-y-4 text-center sm:text-left">
        <h1 class="text-4xl font-bold tracking-tight sm:text-6xl">Valian Masdani&apos;s Site</h1>
        <p class="mx-auto max-w-2xl text-base text-muted-foreground sm:mx-0">
            The digital twin of (almost) everything inside my brain. Technology should make things:
        </p>

        <div class="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            {#each principles as principle (principle.label)}
                <Badge variant="secondary" class="gap-1 rounded-full px-3 py-1 text-sm">
                    <span aria-hidden="true">{principle.emoji}</span>
                    {principle.label}
                </Badge>
            {/each}
        </div>

        <div class="flex items-center justify-center gap-2 sm:justify-start">
            {#each social as item (item.title)}
                <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.title}
                    class="flex size-9 items-center justify-center rounded-md border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                    <item.icon class="size-4" />
                </a>
            {/each}
        </div>
    </section>

    <section class="space-y-4">
        <div class="space-y-1">
            <h2 class="text-2xl font-semibold tracking-tight">🧰 Portfolio</h2>
            <p class="text-sm text-muted-foreground">
                ERP, construction, IoT, point of sale and payments. Some of the real projects are under NDA, so these demos are rebuilt with fake data
                and run entirely in your browser.
            </p>
        </div>

        <DemoCards />
        <div class="grid gap-4 lg:grid-cols-2">
            {#each featuredProjects as project (project.title)}
                <FeaturedProject {project} />
            {/each}
        </div>

        <Button href="/portfolio" variant="outline">
            See all projects
            <ArrowRightIcon class="size-4" />
        </Button>
    </section>

    {#if data.post}
        <article class="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
            <h2 class="text-2xl font-semibold tracking-tight">
                <span aria-hidden="true">👋 </span>
                {data.post.title}
            </h2>

            <!-- Rendered at build time by lib/markdown.ts, which escapes all raw HTML. -->
            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
            <div class="markdown-body">{@html data.post.html}</div>
        </article>
    {/if}

    {#if data.posts.length > 0}
        <section class="space-y-4">
            <div class="space-y-1">
                <h2 class="text-2xl font-semibold tracking-tight">🗺️ The map</h2>
                <p class="text-sm text-muted-foreground">
                    Every corner of the brain, one post at a time. Each card opens with the post's first lines.
                </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
                {#each data.posts as entry (entry.slug)}
                    <a
                        href="/blog/{entry.slug}"
                        class="group flex flex-col gap-3 rounded-2xl border bg-card p-5 shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
                    >
                        <div class="flex items-start justify-between gap-3">
                            <h3 class="font-semibold group-hover:text-primary">
                                <span aria-hidden="true">{entry.emoji} </span>
                                {entry.title}
                            </h3>
                            <span class="shrink-0 text-xs text-muted-foreground">{entry.readingTime} min</span>
                        </div>

                        <p class="line-clamp-3 text-sm leading-snug text-muted-foreground">{entry.excerpt}</p>

                        <p class="mt-auto text-xs text-muted-foreground/70">
                            <time datetime={entry.date}>{entry.formattedDate}</time>
                        </p>
                    </a>
                {/each}
            </div>

            <Button href="/blog" variant="outline">
                Browse all posts
                <ArrowRightIcon class="size-4" />
            </Button>
        </section>
    {/if}
</div>
