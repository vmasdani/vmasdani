import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Unit tests for the site logic in app/lib.
 * The libs are pure and framework-free, so a plain Node environment is enough
 * (Node 18+ provides crypto.subtle and crypto.getRandomValues).
 */
export default defineConfig({
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./app', import.meta.url)),
        },
    },
    test: {
        environment: 'node',
        include: ['app/**/*.test.ts'],
        globals: false,
    },
});
