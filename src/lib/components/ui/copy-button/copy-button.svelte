<script lang="ts">
    import { Button, type ButtonSize, type ButtonVariant } from '#lib/components/ui/button/index.ts';
    import { Clipboard } from '#lib/clipboard.svelte.ts';
    import { CheckIcon, CopyIcon } from 'phosphor-svelte';

    interface Props {
        value: string;
        label?: string;
        disabled?: boolean;
        variant?: ButtonVariant;
        size?: ButtonSize;
        class?: string;
    }

    /**
     * Copy-to-clipboard button with an inline "Copied" state. Used across the
     * client-only tools so every output has the same affordance.
     */
    let { value, label = 'Copy', disabled = false, variant = 'outline', size = 'sm', class: className }: Props = $props();

    const clipboard = new Clipboard();
</script>

<Button type="button" {variant} {size} class={className} onclick={() => void clipboard.copy(value)} disabled={disabled || value === ''}>
    {#if clipboard.copied}
        <CheckIcon />
        Copied
    {:else}
        <CopyIcon />
        {label}
    {/if}
</Button>
