<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { tools } from '#lib/tools.ts';
    import type { Snippet } from 'svelte';

    interface Props {
        slug: string;
        /** Override the registry description, e.g. for longer SEO copy. */
        description?: string;
        /** Optional controls rendered next to the title. */
        actions?: Snippet;
        children: Snippet;
    }

    /**
     * Shared shell for the client-only tools: pulls the title and description
     * from the registry, renders the SEO tags and the heading, and slots the
     * tool body underneath. Keeps each tool page focused on its actual logic.
     */
    let { slug, description, actions, children }: Props = $props();

    const tool = $derived(tools.find((entry) => entry.slug === slug));
    const title = $derived(tool?.title ?? 'Tool');
    const text = $derived(description ?? tool?.description ?? '');
</script>

<Seo {title} description={text} />

<div class="space-y-6">
    <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="space-y-1">
            <h1 class="text-2xl font-semibold tracking-tight">{title}</h1>
            {#if text !== ''}
                <p class="text-sm text-muted-foreground">{text}</p>
            {/if}
        </div>
        {@render actions?.()}
    </div>

    {@render children()}
</div>
