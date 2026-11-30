<script lang="ts">
    import { Separator } from '#lib/components/ui/separator/index.ts';
    import { cn } from '#lib/utils.ts';

    let { class: className }: { class?: string } = $props();
</script>

<Separator data-slot="sidebar-separator" data-sidebar="separator" class={cn('mx-2 w-auto bg-sidebar-border', className)} />
