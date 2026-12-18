<script lang="ts">
    import { Button } from '#lib/components/ui/button/index.ts';
    import { STAGE_LABELS, TENDER_LABELS } from '#lib/portfolio/construction.ts';
    import { construction } from '#lib/portfolio/construction-store.svelte.ts';
    import { wordMatch } from '#lib/portfolio/table.ts';
    import { cn } from '#lib/utils.ts';
    import { Command, Popover } from 'bits-ui';
    import { CaretLeftIcon, CaretRightIcon, CaretUpDownIcon, CheckIcon, MagnifyingGlassIcon } from 'phosphor-svelte';

    /**
     * Searchable combobox (shadcn pattern: popover + command) choosing the
     * project the detail, budget and billing pages work on, with previous /
     * next buttons to walk the register.
     */
    let open = $state(false);
    const project = $derived(construction.project);
    const index = $derived(construction.data.projects.findIndex((p) => p.id === project.id));
</script>

<div class="flex flex-wrap items-center gap-2">
    <Popover.Root bind:open>
        <Popover.Trigger>
            {#snippet child({ props })}
                <Button
                    {...props}
                    variant="outline"
                    class="h-10 w-full justify-between gap-3 sm:w-[28rem]"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Project"
                >
                    <span class="flex min-w-0 items-center gap-2">
                        <span class="font-mono text-xs text-muted-foreground">{project.id.toUpperCase()}</span>
                        <span class="truncate">{project.name}</span>
                    </span>
                    <CaretUpDownIcon class="opacity-50" />
                </Button>
            {/snippet}
        </Popover.Trigger>
        <Popover.Portal>
            <Popover.Content
                data-slot="select-content"
                align="start"
                sideOffset={6}
                class="z-50 w-(--bits-popover-anchor-width) min-w-80 overflow-hidden border bg-popover p-1 text-popover-foreground shadow-lg"
            >
                <Command.Root loop filter={wordMatch}>
                    <div data-slot="command-input-wrapper" class="m-1 flex items-center gap-2 bg-muted/50 px-2.5">
                        <MagnifyingGlassIcon class="size-4 shrink-0 text-muted-foreground" />
                        <Command.Input
                            placeholder="Search {construction.data.projects.length} projects…"
                            class="h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                        />
                    </div>
                    <Command.List class="max-h-80 overflow-y-auto">
                        <Command.Viewport>
                            <Command.Empty class="py-6 text-center text-sm text-muted-foreground">No project found.</Command.Empty>
                            {#each construction.data.projects as p (p.id)}
                                <Command.Item
                                    data-slot="command-item"
                                    value={`${p.id} ${p.name}`}
                                    keywords={[p.client, p.region, TENDER_LABELS[p.tender], STAGE_LABELS[p.stage]]}
                                    onSelect={() => {
                                        construction.select(p.id);
                                        open = false;
                                    }}
                                    class="flex cursor-default items-center gap-2 px-2 py-1.5 text-sm outline-none select-none data-selected:bg-accent data-selected:text-accent-foreground"
                                >
                                    <CheckIcon class={cn('size-4 shrink-0', p.id === project.id ? 'opacity-100' : 'opacity-0')} />
                                    <span class="min-w-0 flex-1">
                                        <span class="block truncate">{p.name}</span>
                                        <span class="block truncate text-[11px] text-muted-foreground">
                                            {p.client} · {TENDER_LABELS[p.tender]} · {STAGE_LABELS[p.stage]}
                                        </span>
                                    </span>
                                    <span class="font-mono text-[10px] text-muted-foreground">{p.id.toUpperCase()}</span>
                                </Command.Item>
                            {/each}
                        </Command.Viewport>
                    </Command.List>
                </Command.Root>
            </Popover.Content>
        </Popover.Portal>
    </Popover.Root>
    <div class="flex items-center gap-1">
        <Button variant="outline" size="icon" onclick={() => construction.step(-1)} aria-label="Previous project"><CaretLeftIcon /></Button>
        <span class="w-20 text-center text-xs text-muted-foreground tabular-nums">{index + 1} / {construction.data.projects.length}</span>
        <Button variant="outline" size="icon" onclick={() => construction.step(1)} aria-label="Next project"><CaretRightIcon /></Button>
    </div>
</div>
