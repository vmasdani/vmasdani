import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import typescript from 'typescript-eslint';

/** @type {import('eslint').Linter.Config[]} */
export default [
    js.configs.recommended,
    ...typescript.configs.recommended,
    ...svelte.configs.recommended,
    {
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
    },
    {
        files: ['**/*.svelte', '**/*.svelte.ts'],
        languageOptions: {
            parserOptions: {
                parser: typescript.parser,
                extraFileExtensions: ['.svelte'],
            },
        },
        rules: {
            // Plain <a href> to internal routes is fine: there is no base path.
            'svelte/no-navigation-without-resolve': 'off',
        },
    },
    {
        ignores: ['node_modules', 'static', 'build', '.svelte-kit', '.cloudflare', 'app', 'games'],
    },
    ...svelte.configs.prettier,
    prettier, // Turn off all rules that might conflict with Prettier
];
