<script lang="ts" generics="TData, TValue, TContext extends HeaderContext<TData, TValue> | CellContext<TData, TValue>">
    import type { CellContext, ColumnDefTemplate, HeaderContext } from '@tanstack/table-core';
    import { RenderComponentConfig, RenderSnippetConfig } from './render-helpers.ts';
    import type { Attachment } from 'svelte/attachments';

    interface Props {
        /** The cell or header field of the column definition. */
        content?: TContext extends HeaderContext<TData, TValue> ? ColumnDefTemplate<HeaderContext<TData, TValue>> : TContext extends CellContext<TData, TValue> ? ColumnDefTemplate<CellContext<TData, TValue>> : never;
        /** The result of `getContext()` on a header or cell. */
        context: TContext;
        attach?: Attachment;
    }

    /** Renders a column's header or cell: plain values, functions returning values, components or snippets. */
    let { content, context, attach }: Props = $props();
</script>

{#if typeof content === 'string'}
    {content}
{:else if content instanceof Function}
    {@const result = content(context as never)}
    {#if result instanceof RenderComponentConfig}
        {@const { component: Component, props } = result}
        <Component {...props} {@attach attach} />
    {:else if result instanceof RenderSnippetConfig}
        {@const { snippet, params } = result}
        <!-- Params pass through untouched: cells often render a plain number or string. -->
        {@render snippet(params)}
    {:else}
        {result}
    {/if}
{/if}
