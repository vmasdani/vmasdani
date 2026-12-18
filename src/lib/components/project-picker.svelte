<script lang="ts">
    import { Select } from '#lib/components/ui/select/index.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';

    /** Selects the construction project the budget, billing and project pages work on. */
    const items = $derived(construction.data.projects.map((p) => ({ value: p.id, label: `${p.name} (${p.tender})` })));
</script>

<Select bind:value={construction.data.selectedId} {items} class="w-full sm:w-96" aria-label="Project" />
