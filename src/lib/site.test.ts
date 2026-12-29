import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { site } from '#lib/site.ts';

const inStatic = (path: string) => new URL(`../../static${path}`, import.meta.url);

describe('site', () => {
    it('has a share picture that link previews can show', () => {
        expect(site.image).toMatch(/\.(png|jpg)$/);
        expect(existsSync(inStatic(site.image))).toBe(true);
    });

    it('links only icons that exist and are not empty', () => {
        const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
        const icons = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)" href="([^"]+)"/g)].map((m) => m[1]);

        expect(icons).toEqual(['/favicon.ico', '/icon.svg', '/icon.png']);
        for (const icon of icons) expect(statSync(inStatic(icon)).size).toBeGreaterThan(0);
    });
});
