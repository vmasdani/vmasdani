<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { SidebarIcon } from 'phosphor-svelte';
    import { useSidebar } from './context.svelte.ts';

    let { class: className }: { class?: string } = $props();

    const sidebar = useSidebar();
</script>

<Button data-sidebar="trigger" data-slot="sidebar-trigger" variant="ghost" size="icon-sm" class={className} onclick={() => sidebar.toggle()}>
    <SidebarIcon />
    <span class="sr-only">Toggle Sidebar</span>
</Button>
