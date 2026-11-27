import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tools } from './tools';

describe('tool registry', () => {
    it('has exactly one page file per registered tool', () => {
        const pages = readdirSync(new URL('../pages/tools/', import.meta.url))
            .filter((file) => file.endsWith('.tsx') && file !== 'index.tsx')
            .map((file) => file.replace(/\.tsx$/, ''))
            .sort();

        expect(tools.map((tool) => tool.slug).sort()).toEqual(pages);
    });
});
