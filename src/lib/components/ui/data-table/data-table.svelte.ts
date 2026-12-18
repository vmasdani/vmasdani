import { createTable, type RowData, type TableOptions, type TableOptionsResolved, type TableState } from '@tanstack/table-core';

/**
 * Svelte 5 adapter for TanStack Table (the shadcn-svelte data-table helper):
 * keeps table state in a rune and re-applies options before each update, so
 * reactive `data` and `state` getters flow into the table.
 */
export function createSvelteTable<TData extends RowData>(options: TableOptions<TData>) {
    const resolvedOptions: TableOptionsResolved<TData> = mergeObjects(
        {
            state: {},
            onStateChange() {},
            renderFallbackValue: null,
            mergeOptions: (defaultOptions: TableOptions<TData>, options: Partial<TableOptions<TData>>) => mergeObjects(defaultOptions, options),
        },
        options,
    );
    const table = createTable(resolvedOptions);
    let state = $state<Partial<TableState>>(table.initialState);

    function updateOptions() {
        table.setOptions((prev) =>
            mergeObjects(prev, options, {
                state: mergeObjects(state, options.state || {}),
                onStateChange: (updater: unknown) => {
                    state = updater instanceof Function ? updater(state) : mergeObjects(state, updater as Partial<TableState>);
                    options.onStateChange?.(updater as never);
                },
            }),
        );
    }

    updateOptions();
    $effect.pre(() => {
        updateOptions();
    });

    return table;
}

type MaybeThunk<T extends object> = T | (() => T | null | undefined);
type Intersection<T extends readonly unknown[]> = (T extends [infer H, ...infer R] ? H & Intersection<R> : unknown) & {};

/** Lazily merges objects (or thunks of them) through a proxy: later sources win, getters stay live. */
export function mergeObjects<Sources extends readonly MaybeThunk<object>[]>(...sources: Sources): Intersection<{ [K in keyof Sources]: Sources[K] }> {
    const resolve = <T extends object>(src: MaybeThunk<T>): T | undefined => (typeof src === 'function' ? (src() ?? undefined) : src);
    const findSourceWithKey = (key: PropertyKey) => {
        for (let i = sources.length - 1; i >= 0; i--) {
            const obj = resolve(sources[i]);

            if (obj && key in obj) {
                return obj;
            }
        }

        return undefined;
    };

    return new Proxy(Object.create(null), {
        get(_, key) {
            const src = findSourceWithKey(key);

            return src?.[key as never];
        },
        has(_, key) {
            return !!findSourceWithKey(key);
        },
        ownKeys(): (string | symbol)[] {
            // A plain set: built per call, never reactive state.
            // eslint-disable-next-line svelte/prefer-svelte-reactivity
            const all = new Set<string | symbol>();

            for (const s of sources) {
                const obj = resolve(s);

                if (obj) {
                    for (const k of Reflect.ownKeys(obj) as (string | symbol)[]) {
                        all.add(k);
                    }
                }
            }

            return [...all];
        },
        getOwnPropertyDescriptor(_, key) {
            const src = findSourceWithKey(key);

            if (!src) {
                return undefined;
            }

            return { configurable: true, enumerable: true, value: (src as Record<PropertyKey, unknown>)[key], writable: true };
        },
    });
}
