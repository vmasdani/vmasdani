import type { Component, ComponentProps, Snippet } from 'svelte';

// Any component: its props are checked through ComponentProps at the call site.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = Component<any>;

/** A component to render in a cell or header, with its props (shadcn-svelte data-table). */
export class RenderComponentConfig<TComponent extends AnyComponent> {
    constructor(
        public component: TComponent,
        public props: ComponentProps<TComponent> | Record<string, never> = {},
    ) {}
}

/** A snippet to render in a cell or header, with its parameter. */
export class RenderSnippetConfig<TProps> {
    constructor(
        public snippet: Snippet<[TProps]>,
        public params: TProps,
    ) {}
}

export function renderComponent<T extends AnyComponent, Props extends ComponentProps<T>>(component: T, props: Props = {} as Props) {
    return new RenderComponentConfig(component, props);
}

export function renderSnippet<TProps>(snippet: Snippet<[TProps]>, params: TProps = {} as TProps) {
    return new RenderSnippetConfig(snippet, params);
}
