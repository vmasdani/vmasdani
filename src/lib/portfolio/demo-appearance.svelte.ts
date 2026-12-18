import { appearance } from '#lib/appearance.svelte.ts';
import { DEMO_APPEARANCE_KEY, parseDemoAppearance, type DemoAppearance } from '#lib/portfolio/demo-theme.ts';

/**
 * Light/dark state of the portfolio demos, separate from the site setting.
 * Browser-only: call enter()/leave() from onMount and its cleanup.
 */
class DemoAppearanceStore {
    current = $state<DemoAppearance>('dark');

    #apply(): void {
        document.documentElement.classList.toggle('dark', this.current === 'dark');
    }

    /** Apply the demo's saved choice (dark by default), its accent and the rounded app theme. Returns the cleanup that restores the site. */
    enter(accent: string): () => void {
        this.current = parseDemoAppearance(localStorage.getItem(DEMO_APPEARANCE_KEY));
        this.#apply();
        document.documentElement.dataset.accent = accent;
        document.documentElement.dataset.theme = 'app';

        return () => {
            delete document.documentElement.dataset.accent;
            delete document.documentElement.dataset.theme;
            appearance.reapply();
        };
    }

    toggle(): void {
        this.current = this.current === 'dark' ? 'light' : 'dark';
        localStorage.setItem(DEMO_APPEARANCE_KEY, this.current);
        this.#apply();
    }
}

export const demoAppearance = new DemoAppearanceStore();
