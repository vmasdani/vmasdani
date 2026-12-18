<script lang="ts">
    import { browser } from '$app/env';
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import Seo from '#lib/components/seo.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { filterPosts } from '#lib/blog.ts';
    import { MagnifyingGlassIcon } from 'phosphor-svelte';

    let { data } = $props();

    // The query string is only known in the browser; the prerendered HTML lists every post.
    const search = $derived(browser ? (page.url.searchParams.get('q') ?? '') : '');
    const visible = $derived(filterPosts(data.posts, search));

    // Follows the URL, but stays editable while typing (writable $derived).
    let term = $derived(search);

    function submit(event: SubmitEvent) {
        event.preventDefault();

        const query = term.trim();

        void goto(query ? `?q=${encodeURIComponent(query)}` : page.url.pathname, { replace: true, reset: false });
    }
</script>

<Seo title="Blog" description="Notes, tutorials and things I build. Written in Markdown." />

<div class="space-y-8">
    <div class="space-y-2">
        <h1 class="text-3xl font-semibold tracking-tight">Blog</h1>
        <p class="text-muted-foreground">Notes, tutorials and things I build. Written in Markdown.</p>
    </div>

    <form onsubmit={submit} class="relative max-w-sm">
        <MagnifyingGlassIcon class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input bind:value={term} placeholder="Search posts..." class="pl-9" aria-label="Search posts" />
    </form>

    {#if visible.length === 0}
        <p class="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
            No posts found{search ? ` for "${search}"` : ''}.
        </p>
    {:else}
        <ul class="divide-y divide-border">
            {#each visible as post (post.slug)}
                <li>
                    <a
                        href="/blog/{post.slug}"
                        class="group -mx-4 flex flex-col gap-2 rounded-md px-4 py-5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-start sm:justify-between"
                    >
                        <div class="space-y-1.5">
                            <h2 class="font-medium group-hover:text-primary">
                                <span aria-hidden="true">{post.emoji} </span>
                                {post.title}
                            </h2>
                            <p class="max-w-2xl text-sm text-muted-foreground">{post.description}</p>
                            {#if post.tags.length > 0}
                                <div class="flex flex-wrap gap-1.5 pt-1">
                                    {#each post.tags as tag (tag)}
                                        <Badge variant="secondary">{tag}</Badge>
                                    {/each}
                                </div>
                            {/if}
                        </div>
                        <div class="flex shrink-0 items-center gap-3 text-xs text-muted-foreground sm:flex-col sm:items-end sm:gap-1">
                            <time datetime={post.date}>{post.formattedDate}</time>
                            <span>{post.readingTime} min read</span>
                        </div>
                    </a>
                </li>
            {/each}
        </ul>
    {/if}
</div>
