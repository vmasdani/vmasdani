<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { featuredProject } from '#lib/portfolio.ts';
    import { ArrowSquareOutIcon, GithubLogoIcon } from 'phosphor-svelte';
</script>

<a
    href={featuredProject.href}
    target="_blank"
    rel="noopener noreferrer"
    class="group block overflow-hidden rounded-2xl border bg-card shadow-xs transition-all hover:border-primary/40 hover:shadow-md"
>
    <img
        src={featuredProject.image}
        alt={featuredProject.imageAlt}
        width="1200"
        height="566"
        loading="lazy"
        class="aspect-[1200/566] w-full object-cover"
    />
    <div class="space-y-2 p-5">
        <div class="flex items-center justify-between gap-2">
            <h3 class="flex items-center gap-2 text-lg font-semibold group-hover:text-primary">
                <GithubLogoIcon class="size-5" />
                {featuredProject.title}
            </h3>
            <ArrowSquareOutIcon class="size-4 text-muted-foreground" />
        </div>
        <p class="text-sm text-muted-foreground">{featuredProject.summary}</p>
        <div class="flex flex-wrap gap-1.5">
            <Badge variant="secondary">Featured</Badge>
            {#each featuredProject.stack as tech (tech)}
                <Badge variant="outline">{tech}</Badge>
            {/each}
        </div>
    </div>
</a>
