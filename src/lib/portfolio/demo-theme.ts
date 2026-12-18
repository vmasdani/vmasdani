/**
 * Portfolio demos open in dark mode by default and keep their own light/dark
 * choice, separate from the site's appearance setting. The inline script in
 * src/app.html applies it before first paint on /portfolio/{demo} routes.
 */
export const DEMO_APPEARANCE_KEY = 'portfolio-appearance';

export type DemoAppearance = 'light' | 'dark';

export function parseDemoAppearance(raw: string | null): DemoAppearance {
    return raw === 'light' ? 'light' : 'dark';
}

/** True inside a demo app (/portfolio/erp, /portfolio/erp/inventory), false for the portfolio index and the rest of the site. */
export function isDemoPath(pathname: string): boolean {
    return /^\/portfolio\/[^/]+(\/[^/]+)?\/?$/.test(pathname);
}
