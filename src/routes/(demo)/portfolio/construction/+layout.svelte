<script lang="ts">
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import DemoApp from '#lib/components/demo-app.svelte';
    import { STAGE_LABELS, TENDER_LABELS } from '#lib/portfolio/construction.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { persisted } from '#lib/portfolio/persist.svelte.ts';
    import { BuildingsIcon } from 'phosphor-svelte';

    let { children } = $props();

    persisted(
        'portfolio-construction-v3',
        () => construction.data,
        (value) => (construction.data = value),
    );

    // Pages that work on the selected project show it in the breadcrumb.
    const crumb = $derived(/\/(projects|budget|billing)\/?$/.test(page.url.pathname) ? construction.project.name : undefined);
</script>

<DemoApp
    slug="construction"
    onreset={() => construction.reset()}
    {crumb}
    commands={() => [
        {
            heading: 'Projects',
            items: construction.data.projects.map((p) => ({
                id: p.id,
                label: p.name,
                hint: `${p.id.toUpperCase()} · ${TENDER_LABELS[p.tender]}`,
                keywords: [p.client, p.region, STAGE_LABELS[p.stage], p.workType ?? ''],
                icon: BuildingsIcon,
                onselect: () => {
                    construction.select(p.id);
                    goto('/portfolio/construction/projects');
                },
            })),
        },
    ]}
>
    {@render children()}
</DemoApp>
