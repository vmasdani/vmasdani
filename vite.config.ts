import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { sveltePhosphorOptimize } from 'phosphor-svelte/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

/**
 * Fully static build: adapter-static prerenders every page, post and crawler
 * file into build/, which is deployed as an assets-only Cloudflare Worker.
 * There is no server runtime.
 */
export default defineConfig({
    plugins: [
        tailwindcss(),
        sveltekit({
            adapter: adapter({ pages: 'build', assets: 'build', strict: true }),
            // 404.html is served for any unknown path, so asset URLs must be absolute.
            paths: { relative: false },
            prerender: { entries: ['*', '/404'] },
        }),
        // Rewrites barrel imports to per-icon modules; must run after Svelte compiles.
        sveltePhosphorOptimize(),
    ],
    test: {
        environment: 'node',
        include: ['src/**/*.test.ts'],
        globals: false,
    },
});
