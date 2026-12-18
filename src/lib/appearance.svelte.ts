export type Appearance = 'light' | 'dark' | 'system';

import { isDemoPath } from '#lib/portfolio/demo-theme.ts';

const STORAGE_KEY = 'appearance';

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

function savedAppearance(): Appearance {
    return (localStorage.getItem(STORAGE_KEY) as Appearance | null) ?? 'system';
}

function applyTheme(appearance: Appearance): void {
    const isDark = appearance === 'dark' || (appearance === 'system' && prefersDark());

    document.documentElement.classList.toggle('dark', isDark);
}

/**
 * Light/dark/system choice persisted in localStorage. The inline script in
 * app.html applies it before first paint; this keeps it in sync afterwards.
 * Browser-only: create it inside onMount / $effect or call init() there.
 */
class AppearanceStore {
    current = $state<Appearance>('system');

    /** Load the saved choice and follow OS theme changes. Returns a cleanup function. */
    init(): () => void {
        this.current = savedAppearance();
        applyTheme(this.current);

        const query = window.matchMedia('(prefers-color-scheme: dark)');
        // Portfolio demos manage their own light/dark choice (lib/portfolio/demo-appearance.svelte.ts).
        const onChange = () => !isDemoPath(location.pathname) && applyTheme(savedAppearance());

        query.addEventListener('change', onChange);

        return () => query.removeEventListener('change', onChange);
    }

    /** Re-apply the saved site choice, e.g. after leaving a portfolio demo. */
    reapply(): void {
        applyTheme(savedAppearance());
    }

    set(mode: Appearance): void {
        this.current = mode;
        localStorage.setItem(STORAGE_KEY, mode);
        applyTheme(mode);
    }
}

export const appearance = new AppearanceStore();
