<script lang="ts">
    import PostGuide from '#lib/components/post-guide.svelte';
    import PostInfographic from '#lib/components/post-infographic.svelte';
    import Seo from '#lib/components/seo.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { ArrowLeftIcon } from 'phosphor-svelte';

    let { data } = $props();

    const post = $derived(data.post);
</script>

<Seo
    title={post.title}
    description={post.description}
    type="article"
    publishedTime={post.date}
    tags={post.tags}
    jsonLd={{
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        keywords: post.tags.join(', '),
        author: { '@type': 'Person', name: 'Valian Masdani' },
    }}
/>

<article class="space-y-6">
    <a href="/blog" class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon class="size-4" />
        Back to blog
    </a>

    <header class="space-y-3">
        <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">
            <span aria-hidden="true">{post.emoji} </span>
            {post.title}
        </h1>
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <time datetime={post.date}>{post.formattedDate}</time>
            <span aria-hidden="true">&middot;</span>
            <span>{post.readingTime} min read</span>
        </div>
        {#if post.tags.length > 0}
            <div class="flex flex-wrap gap-1.5">
                {#each post.tags as tag (tag)}
                    <Badge variant="secondary">{tag}</Badge>
                {/each}
            </div>
        {/if}
    </header>

    {#if post.guide}
        <PostGuide guide={post.guide} />
    {:else if post.infographic.length > 0}
        <PostInfographic points={post.infographic} />
    {/if}

    <!-- Rendered at build time by lib/markdown.ts, which escapes all raw HTML. -->
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    <div class="markdown-body">{@html post.html}</div>
</article>
