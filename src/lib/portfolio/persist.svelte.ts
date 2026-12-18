import { onMount } from 'svelte';

/**
 * Keep a demo's state in localStorage. Call during component init: the saved
 * value is loaded on mount (never during prerender), then every change is
 * written back. The data never leaves the visitor's browser.
 */
export function persisted<T>(key: string, get: () => T, set: (value: T) => void): void {
    let loaded = false;

    onMount(() => {
        try {
            const raw = localStorage.getItem(key);

            if (raw !== null) {
                set(JSON.parse(raw) as T);
            }
        } catch {
            localStorage.removeItem(key);
        }

        loaded = true;
    });

    $effect(() => {
        const json = JSON.stringify(get());

        if (loaded) {
            localStorage.setItem(key, json);
        }
    });
}
