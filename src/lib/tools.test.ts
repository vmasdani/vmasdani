import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tools } from './tools';

describe('tool registry', () => {
    it('has exactly one route per registered tool', () => {
        const routes = new URL('../routes/(site)/tools/', import.meta.url);
        const pages = readdirSync(routes, { withFileTypes: true })
            .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/+page.svelte`, routes)))
            .map((entry) => entry.name)
            .sort();

        expect(tools.map((tool) => tool.slug).sort()).toEqual(pages);
    });
});
