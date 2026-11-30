<script lang="ts" module>
    export interface SelectOption<V extends string = string> {
        value: V;
        label: string;
        disabled?: boolean;
    }
</script>

<script lang="ts" generics="T extends string">
    import { cn } from '#lib/utils.ts';
    import { Select as SelectPrimitive } from 'bits-ui';
    import { CaretDownIcon, CaretUpIcon, CheckIcon } from 'phosphor-svelte';

    interface Props {
        value: T;
        items: SelectOption<T>[];
        id?: string;
        /** Classes for the trigger button. */
        class?: string;
        size?: 'sm' | 'default';
        disabled?: boolean;
        placeholder?: string;
        'aria-label'?: string;
        onValueChange?: (value: T) => void;
    }

    /**
     * Single-value select: the trigger shows the selected label and the popup
     * lists `items`. Same look as the shadcn/ui (radix-lyra) Select.
     */
    let { value = $bindable(), items, id, class: className, size = 'default', disabled = false, placeholder, 'aria-label': ariaLabel, onValueChange }: Props = $props();

    const selected = $derived(items.find((item) => item.value === value));
</script>

<SelectPrimitive.Root type="single" bind:value={() => value, (next) => ((value = next as T), onValueChange?.(next as T))} {items} {disabled}>
    <SelectPrimitive.Trigger
        {id}
        aria-label={ariaLabel}
        data-slot="select-trigger"
        data-size={size}
        class={cn(
            "flex w-fit items-center justify-between gap-1.5 rounded-none border border-input bg-transparent py-2 pr-2 pl-2.5 text-xs whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-none *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
            className,
        )}
    >
        <span data-slot="select-value">{selected?.label ?? placeholder ?? ''}</span>
        <CaretDownIcon class="pointer-events-none size-4 text-muted-foreground" />
    </SelectPrimitive.Trigger>

    <SelectPrimitive.Portal>
        <SelectPrimitive.Content
            data-slot="select-content"
            sideOffset={4}
            class="relative z-50 max-h-(--bits-select-content-available-height) min-w-[max(--spacing(36),var(--bits-select-anchor-width))] origin-(--bits-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-none bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
        >
            <SelectPrimitive.ScrollUpButton class="z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4">
                <CaretUpIcon />
            </SelectPrimitive.ScrollUpButton>
            <SelectPrimitive.Viewport>
                {#each items as item (item.value)}
                    <SelectPrimitive.Item
                        value={item.value}
                        label={item.label}
                        disabled={item.disabled}
                        data-slot="select-item"
                        class="relative flex w-full cursor-default items-center gap-2 rounded-none py-2 pr-8 pl-2 text-xs outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
                    >
                        {#snippet children({ selected })}
                            <span class="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
                                {#if selected}
                                    <CheckIcon class="pointer-events-none" />
                                {/if}
                            </span>
                            {item.label}
                        {/snippet}
                    </SelectPrimitive.Item>
                {/each}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton class="z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4">
                <CaretDownIcon />
            </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
</SelectPrimitive.Root>
