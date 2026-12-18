<script lang="ts">
    import { page } from '$app/state';
    import Seo from '#lib/components/seo.svelte';
    import { Button } from '#lib/components/ui/button/index.ts';

    const notFound = $derived(page.status === 404);
</script>

<Seo
    title={notFound ? 'Page not found' : 'Something went wrong'}
    description={notFound ? 'This page does not exist.' : 'An unexpected error occurred.'}
/>

<div class="space-y-4 py-16 text-center">
    <p class="text-6xl" aria-hidden="true">🧭</p>
    <h1 class="text-3xl font-semibold tracking-tight">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
    <p class="text-muted-foreground">
        {notFound ? 'The page you are looking for does not exist or has moved.' : (page.error?.message ?? 'Please try again.')}
    </p>
    <div class="flex justify-center gap-2">
        <Button href="/">Home</Button>
        <Button href="/tools" variant="outline">Utilities</Button>
    </div>
</div>
