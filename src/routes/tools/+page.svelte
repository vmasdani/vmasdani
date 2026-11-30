<script lang="ts">
    import Seo from '#lib/components/seo.svelte';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { searchTools, toolCategories, toolPath, tools } from '#lib/tools.ts';
    import { MagnifyingGlassIcon } from 'phosphor-svelte';

    let query = $state('');

    const results = $derived(searchTools(query));
    const isSearching = $derived(query.trim() !== '');
    const groups = $derived(
        toolCategories
            .map((category) => ({ ...category, tools: results.filter((tool) => tool.category === category.id) }))
            .filter((category) => category.tools.length > 0),
    );
</script>

<Seo
    title="Utilities"
    description="Free browser-based network, image and on-device AI utilities: ping, speed test, port scanner, DNS, IP check, background removal, OCR, barcode scanning and more. No sign-up, nothing stored."
    jsonLd={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Utilities',
        description: 'Free browser-based network, image and on-device AI utilities.',
    }}
/>

<div class="space-y-8">
    <div class="space-y-2">
        <h1 class="text-3xl font-semibold tracking-tight">Utilities</h1>
        <p class="text-muted-foreground">
            A growing set of small tools. Everything runs in your browser; network checks call public services like Globalping and Cloudflare DNS
            directly. No sign-up, nothing stored.
        </p>
    </div>

    <div class="relative">
        <MagnifyingGlassIcon class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" bind:value={query} placeholder="Search {tools.length} tools..." aria-label="Search tools" class="h-11 pl-9 text-sm" />
    </div>

    {#if results.length === 0}
        <div class="rounded-none border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No tools match &ldquo;{query}&rdquo;.
        </div>
    {:else}
        {#each groups as category (category.id)}
            <div class="space-y-4">
                {#if !isSearching}
                    <h2 class="text-sm font-medium tracking-wide text-muted-foreground uppercase">{category.label}</h2>
                {/if}

                <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {#each category.tools as tool (tool.slug)}
                        <a href={toolPath(tool.slug)} class="group">
                            <Card class="h-full transition-colors group-hover:border-primary/50">
                                <CardHeader>
                                    <tool.icon class="size-6 text-primary" />
                                    <CardTitle class="pt-1">{tool.title}</CardTitle>
                                    <CardDescription>{tool.description}</CardDescription>
                                </CardHeader>
                                <CardContent class="text-sm font-medium text-primary">Open &rarr;</CardContent>
                            </Card>
                        </a>
                    {/each}
                </div>
            </div>
        {/each}
    {/if}
</div>
