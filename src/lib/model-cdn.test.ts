import { BACKGROUND_REMOVAL_VERSION, MODEL_PACKAGE_VERSIONS, MODEL_URLS, ocrLanguageDataUrl } from '#lib/model-cdn.ts';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function installedVersion(name: string): string {
    return JSON.parse(readFileSync(new URL(`../../node_modules/${name}/package.json`, import.meta.url), 'utf8')).version;
}

describe('model CDN versions', () => {
    it.each(Object.entries(MODEL_PACKAGE_VERSIONS))('pins %s to the installed version', (name, version) => {
        expect(version).toBe(installedVersion(name));
    });

    it('uses absolute https URLs for every asset', () => {
        for (const url of Object.values(MODEL_URLS)) {
            expect(url).toMatch(/^https:\/\//);
        }
    });

    it('loads the background remover library and its models at the same version', () => {
        expect(MODEL_URLS.backgroundRemovalModule).toBe(`https://cdn.jsdelivr.net/npm/@imgly/background-removal@${BACKGROUND_REMOVAL_VERSION}/+esm`);
        expect(MODEL_URLS.backgroundRemovalPublicPath).toContain(`/background-removal-data/${BACKGROUND_REMOVAL_VERSION}/`);
    });

    it('builds a per-language tessdata folder without a trailing slash', () => {
        expect(ocrLanguageDataUrl('eng')).toBe('https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int');
    });
});
