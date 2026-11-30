<script lang="ts">
    import { UploadSimpleIcon } from 'phosphor-svelte';
    import type { Snippet } from 'svelte';

    interface Props {
        /** Comma-separated accept list, e.g. "image/png,image/jpeg". */
        accept?: string;
        multiple?: boolean;
        disabled?: boolean;
        onFiles: (files: File[]) => void;
        /** Icon shown above the label. Defaults to an upload arrow. */
        icon?: Snippet;
        label: string;
        hint?: string;
        class?: string;
    }

    /**
     * Shared drag-and-drop / click file picker for the client-only tools. Purely
     * presentational: it hands the selected File[] back and lets the page validate.
     */
    let { accept, multiple = false, disabled = false, onFiles, icon, label, hint, class: className = '' }: Props = $props();

    let input: HTMLInputElement | undefined = $state();
    let dragOver = $state(false);

    function open() {
        if (!disabled) {
            input?.click();
        }
    }

    function handleFiles(fileList: FileList | null | undefined) {
        if (disabled || !fileList || fileList.length === 0) {
            return;
        }

        onFiles(Array.from(fileList));
    }

    const stateClass = $derived(
        dragOver ? 'border-primary text-primary' : disabled ? 'text-muted-foreground/50' : 'text-muted-foreground hover:border-primary/50',
    );
</script>

<div
    role="button"
    tabindex={disabled ? -1 : 0}
    aria-label={label}
    aria-disabled={disabled}
    onclick={open}
    onkeydown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            open();
        }
    }}
    ondragover={(event) => {
        event.preventDefault();

        if (!disabled) {
            dragOver = true;
        }
    }}
    ondragleave={() => (dragOver = false)}
    ondrop={(event) => {
        event.preventDefault();
        dragOver = false;
        handleFiles(event.dataTransfer?.files);
    }}
    class="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-input px-4 text-center text-sm transition-colors {stateClass} {className}"
>
    <span class="size-6">
        {#if icon}
            {@render icon()}
        {:else}
            <UploadSimpleIcon class="size-6" />
        {/if}
    </span>
    <span class="font-medium">{label}</span>
    {#if hint}
        <span class="max-w-md text-xs">{hint}</span>
    {/if}
    <input
        bind:this={input}
        type="file"
        {accept}
        {multiple}
        {disabled}
        class="hidden"
        onchange={(event) => {
            handleFiles(event.currentTarget.files);
            event.currentTarget.value = '';
        }}
    />
</div>
