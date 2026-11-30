export type Appearance = 'light' | 'dark' | 'system';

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
        const onChange = () => applyTheme(savedAppearance());

        query.addEventListener('change', onChange);

        return () => query.removeEventListener('change', onChange);
    }

    set(mode: Appearance): void {
        this.current = mode;
        localStorage.setItem(STORAGE_KEY, mode);
        applyTheme(mode);
    }
}

export const appearance = new AppearanceStore();
