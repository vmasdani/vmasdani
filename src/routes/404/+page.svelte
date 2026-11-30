<script lang="ts">
    // Prerendered as /404 -> build/404.html, served by the assets Worker for unknown paths (notFoundHandling: 404-page).
    import Seo from '#lib/components/seo.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';
</script>

<Seo title="Page not found" description="This page does not exist." />

<div class="space-y-4 py-16 text-center">
    <p class="text-6xl" aria-hidden="true">🧭</p>
    <h1 class="text-3xl font-semibold tracking-tight">Page not found</h1>
    <p class="text-muted-foreground">The page you are looking for does not exist or has moved.</p>
    <div class="flex justify-center gap-2">
        <Button href="/">Home</Button>
        <Button href="/tools" variant="outline">Utilities</Button>
    </div>
</div>
