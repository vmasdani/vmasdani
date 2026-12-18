import { demoForPath, featuredProject, portfolioDemos, portfolioProjects } from '#lib/portfolio.ts';
import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('portfolio registry', () => {
    it('has exactly one route per demo', () => {
        const routes = new URL('../routes/portfolio/', import.meta.url);
        const pages = readdirSync(routes, { withFileTypes: true })
            .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/+page.svelte`, routes)))
            .map((entry) => entry.name)
            .sort();

        expect(portfolioDemos.map((demo) => demo.slug).sort()).toEqual(pages);
    });

    it('gives every demo its own accent', () => {
        expect(new Set(portfolioDemos.map((demo) => demo.accent)).size).toBe(portfolioDemos.length);
    });

    it('links projects to existing demos and keeps NDA work free of repos', () => {
        const slugs = new Set(portfolioDemos.map((demo) => demo.slug));

        for (const project of portfolioProjects) {
            if (project.demo) {
                expect(slugs.has(project.demo)).toBe(true);
            }

            if (project.nda) {
                expect(project.repos).toEqual([]);
            }

            for (const repo of project.repos) {
                expect(repo.href).toMatch(/^https:\/\/github\.com\/(vmasdani|valiangspe)\//);
            }
        }
    });

    it('ships the featured image', () => {
        expect(existsSync(new URL(`../../static${featuredProject.image}`, import.meta.url))).toBe(true);
    });

    it('resolves demo paths', () => {
        expect(demoForPath('/portfolio/pos')?.title).toBe('Practical POS');
        expect(demoForPath('/portfolio')).toBeUndefined();
        expect(demoForPath('/tools/uuid')).toBeUndefined();
    });
});
