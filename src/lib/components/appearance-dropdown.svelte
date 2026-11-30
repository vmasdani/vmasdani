<script lang="ts">
    import { appearance, type Appearance } from '#lib/appearance.svelte.ts';
    import { buttonVariants } from '#lib/components/ui/button/index.ts';
    import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '#lib/components/ui/dropdown-menu/index.ts';
    import { cn } from '#lib/utils.ts';
    import { DesktopIcon, MoonIcon, SunIcon } from 'phosphor-svelte';
    import { onMount } from 'svelte';

    let { class: className = '' }: { class?: string } = $props();

    const options: { mode: Appearance; label: string; icon: typeof SunIcon }[] = [
        { mode: 'light', label: 'Light', icon: SunIcon },
        { mode: 'dark', label: 'Dark', icon: MoonIcon },
        { mode: 'system', label: 'System', icon: DesktopIcon },
    ];

    const CurrentIcon = $derived(options.find((option) => option.mode === appearance.current)?.icon ?? DesktopIcon);

    onMount(() => appearance.init());
</script>

<div class={className}>
    <DropdownMenu>
        <DropdownMenuTrigger class={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'h-9 w-9 rounded-md')}>
            <CurrentIcon class="h-5 w-5" />
            <span class="sr-only">Toggle theme</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
            {#each options as option (option.mode)}
                <DropdownMenuItem onSelect={() => appearance.set(option.mode)}>
                    <span class="flex items-center gap-2">
                        <option.icon class="h-5 w-5" />
                        {option.label}
                    </span>
                </DropdownMenuItem>
            {/each}
        </DropdownMenuContent>
    </DropdownMenu>
</div>
