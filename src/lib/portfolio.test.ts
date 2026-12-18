import { demoForPath, demoPath, featuredProject, portfolioDemos, portfolioProjects, sectionForPath } from '#lib/portfolio.ts';
import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('portfolio registry', () => {
    const routes = new URL('../routes/(demo)/portfolio/', import.meta.url);

    it('has exactly one app per demo', () => {
        const pages = readdirSync(routes, { withFileTypes: true })
            .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/+layout.svelte`, routes)))
            .map((entry) => entry.name)
            .sort();

        expect(portfolioDemos.map((demo) => demo.slug).sort()).toEqual(pages);
    });

    it('has exactly one page per demo section', () => {
        for (const demo of portfolioDemos) {
            const base = new URL(`${demo.slug}/`, routes);
            const pages = readdirSync(base, { withFileTypes: true })
                .filter((entry) => entry.isDirectory() && existsSync(new URL(`${entry.name}/+page.svelte`, base)))
                .map((entry) => entry.name);

            expect(existsSync(new URL('+page.svelte', base))).toBe(true);
            expect(
                demo.sections
                    .map((section) => section.slug)
                    .filter(Boolean)
                    .sort(),
            ).toEqual(pages.sort());
            expect(demo.sections[0].slug).toBe('');
        }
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

        const erp = demoForPath('/portfolio/erp/purchasing')!;
        expect(erp.slug).toBe('erp');
        expect(sectionForPath(erp, '/portfolio/erp/purchasing')?.title).toBe('Purchasing');
        expect(sectionForPath(erp, '/portfolio/erp')?.slug).toBe('');
        expect(demoPath('erp', 'ledger')).toBe('/portfolio/erp/ledger');
        expect(demoPath('erp')).toBe('/portfolio/erp');
    });
});
