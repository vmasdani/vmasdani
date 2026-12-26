<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import type { FeaturedProject } from '#lib/portfolio.ts';
    import { ArrowSquareOutIcon, GameControllerIcon, GithubLogoIcon } from 'phosphor-svelte';

    let { project }: { project: FeaturedProject } = $props();
</script>

<!-- rel="external": a playable project is static files, not a route, so the router and the prerender crawl must leave it alone -->
<div class="overflow-hidden rounded-2xl border bg-card shadow-xs transition-all hover:border-primary/40 hover:shadow-md">
    <a href={project.href} target="_blank" rel={project.play ? 'external noopener noreferrer' : 'noopener noreferrer'} class="group block">
        <img src={project.image} alt={project.imageAlt} width="1200" height="566" loading="lazy" class="aspect-[1200/566] w-full object-cover" />
        <div class="space-y-2 p-5">
            <div class="flex items-center justify-between gap-2">
                <h3 class="flex items-center gap-2 text-lg font-semibold group-hover:text-primary">
                    {#if project.play}
                        <GameControllerIcon class="size-5" />
                    {:else}
                        <GithubLogoIcon class="size-5" />
                    {/if}
                    {project.title}
                </h3>
                <ArrowSquareOutIcon class="size-4 text-muted-foreground" />
            </div>
            <p class="text-sm text-muted-foreground">{project.summary}</p>
            <div class="flex flex-wrap gap-1.5">
                <Badge variant="secondary">{project.play ? 'Play in your browser' : 'Featured'}</Badge>
                {#each project.stack as tech (tech)}
                    <Badge variant="outline">{tech}</Badge>
                {/each}
            </div>
        </div>
    </a>
    {#if project.source}
        <!-- a link inside a link is not valid HTML, so the source link is a second row of the card -->
        <a
            href={project.source}
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-2 border-t px-5 py-3 text-sm text-muted-foreground hover:text-primary"
        >
            <GithubLogoIcon class="size-4" />
            Source code on GitHub
            <ArrowSquareOutIcon class="ml-auto size-4" />
        </a>
    {/if}
</div>
