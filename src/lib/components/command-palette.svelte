<script lang="ts" module>
    import type { Icon } from '#lib/tools.ts';

    export interface PaletteItem {
        id: string;
        label: string;
        /** Secondary text on the right (code, status). */
        hint?: string;
        /** Extra words to match, e.g. client or region. */
        keywords?: string[];
        icon?: Icon;
        onselect: () => void;
    }

    export interface PaletteGroup {
        heading: string;
        items: PaletteItem[];
    }
</script>

<script lang="ts">
    import { wordMatch } from '#lib/portfolio/table.ts';
    import { cn } from '#lib/utils.ts';
    import { Command, Dialog } from 'bits-ui';
    import { MagnifyingGlassIcon } from 'phosphor-svelte';

    interface Props {
        open: boolean;
        groups: PaletteGroup[];
    }

    /** ⌘K / Ctrl+K palette: fuzzy search over pages, records and actions of a demo. */
    let { open = $bindable(), groups }: Props = $props();

    let search = $state('');
    // Large record groups are capped until the user types, so the list opens fast.
    const CAP = 8;

    function run(item: PaletteItem) {
        open = false;
        search = '';
        item.onselect();
    }
</script>

<Dialog.Root bind:open onOpenChange={(next) => !next && (search = '')}>
    <Dialog.Portal>
        <Dialog.Overlay
            class="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
        />
        <Dialog.Content
            data-slot="command-dialog"
            class="fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden border bg-popover text-popover-foreground shadow-2xl data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95"
        >
            <Dialog.Title class="sr-only">Search pages, records and actions</Dialog.Title>
            <Command.Root loop filter={wordMatch} class="flex flex-col">
                <div data-slot="command-input-wrapper" class="m-2 flex items-center gap-2 bg-muted/50 px-3">
                    <MagnifyingGlassIcon class="size-4 shrink-0 text-muted-foreground" />
                    <Command.Input
                        bind:value={search}
                        placeholder="Search pages, records, actions…"
                        class="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                    />
                    <kbd class="rounded border px-1.5 font-mono text-[10px] text-muted-foreground">esc</kbd>
                </div>
                <Command.List class="max-h-[60vh] overflow-y-auto px-2 pb-2">
                    <Command.Viewport>
                        <Command.Empty class="py-8 text-center text-sm text-muted-foreground">No results.</Command.Empty>
                        {#each groups as group (group.heading)}
                            {@const items = search === '' ? group.items.slice(0, CAP) : group.items}
                            {#if items.length > 0}
                                <Command.Group>
                                    <Command.GroupHeading class="px-2 pt-3 pb-1 text-xs font-medium text-muted-foreground">
                                        {group.heading}{search === '' && group.items.length > CAP
                                            ? ` · type to search all ${group.items.length}`
                                            : ''}
                                    </Command.GroupHeading>
                                    <Command.GroupItems>
                                        {#each items as item (item.id)}
                                            <Command.Item
                                                data-slot="command-item"
                                                value={`${group.heading}:${item.id}:${item.label}`}
                                                keywords={[item.label, ...(item.keywords ?? []), ...(item.hint ? [item.hint] : [])]}
                                                onSelect={() => run(item)}
                                                class={cn(
                                                    'flex cursor-default items-center gap-2 px-2 py-2 text-sm outline-none select-none data-selected:bg-accent data-selected:text-accent-foreground',
                                                )}
                                            >
                                                {#if item.icon}<item.icon class="size-4 shrink-0 text-muted-foreground" />{/if}
                                                <span class="flex-1 truncate">{item.label}</span>
                                                {#if item.hint}<span class="shrink-0 font-mono text-[11px] text-muted-foreground">
                                                        {item.hint}
                                                    </span>{/if}
                                            </Command.Item>
                                        {/each}
                                    </Command.GroupItems>
                                </Command.Group>
                            {/if}
                        {/each}
                    </Command.Viewport>
                </Command.List>
                <div class="flex items-center gap-3 border-t px-3 py-2 text-[11px] text-muted-foreground">
                    <span><kbd class="font-mono">↑↓</kbd> move</span>
                    <span><kbd class="font-mono">↵</kbd> open</span>
                    <span class="ml-auto"><kbd class="font-mono">⌘K</kbd> / <kbd class="font-mono">Ctrl K</kbd> toggle</span>
                </div>
            </Command.Root>
        </Dialog.Content>
    </Dialog.Portal>
</Dialog.Root>
