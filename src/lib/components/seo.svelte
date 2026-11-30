<script lang="ts">
    import { page } from '$app/state';
    import { site } from '#lib/site.ts';

    interface Props {
        title: string;
        description: string;
        type?: 'website' | 'article';
        image?: string;
        publishedTime?: string;
        tags?: string[];
        jsonLd?: Record<string, unknown>;
    }

    /**
     * Central place for per-page meta tags. <svelte:head> content is baked into
     * each prerendered HTML file, so crawlers get it without running JS.
     * Site-wide defaults come from lib/site.ts.
     */
    let { title, description, type = 'website', image, publishedTime, tags, jsonLd }: Props = $props();

    const canonical = $derived(`${site.url}${page.url.pathname}`);
    const ogImage = $derived.by(() => {
        const path = image ?? site.image;

        return path.startsWith('http') ? path : `${site.url}${path}`;
    });
    const ldJson = $derived(jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</` + 'script>' : '');
</script>

<svelte:head>
    <title>{title} - {site.name}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={canonical} />

    <meta property="og:type" content={type} />
    <meta property="og:site_name" content={site.name} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content={ogImage} />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
    <meta name="twitter:image" content={ogImage} />
    {#if site.twitter}
        <meta name="twitter:site" content={site.twitter} />
    {/if}

    {#if type === 'article' && publishedTime}
        <meta property="article:published_time" content={publishedTime} />
    {/if}
    {#if type === 'article' && tags}
        {#each tags as tag (tag)}
            <meta property="article:tag" content={tag} />
        {/each}
    {/if}

    <!-- JSON.stringify output with "<" escaped, so it cannot close the script tag. -->
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {@html ldJson}
</svelte:head>
