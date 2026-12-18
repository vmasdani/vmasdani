import { describe, expect, it } from 'vitest';
import { robotsTxt, sitemapEntries, sitemapTxt, sitemapXml } from './sitemap';

describe('sitemap', () => {
    const entries = sitemapEntries('https://example.test', [{ slug: 'hello', date: '2026-01-02' }], ['ping'], ['erp']);

    it('lists home, portfolio, every demo, blog, every post, tools and every tool', () => {
        expect(entries.map((entry) => entry.loc)).toEqual([
            'https://example.test/',
            'https://example.test/portfolio',
            'https://example.test/portfolio/erp',
            'https://example.test/blog',
            'https://example.test/blog/hello',
            'https://example.test/tools',
            'https://example.test/tools/ping',
        ]);
    });

    it('renders xml with lastmod for posts only', () => {
        const xml = sitemapXml(entries);

        expect(xml).toContain('<loc>https://example.test/blog/hello</loc>\n    <lastmod>2026-01-02</lastmod>');
        expect(xml.match(/<lastmod>/g)).toHaveLength(1);
    });

    it('renders the text sitemap and robots.txt', () => {
        expect(sitemapTxt(entries).split('\n')).toContain('https://example.test/tools/ping');
        expect(robotsTxt('https://example.test')).toContain('Sitemap: https://example.test/sitemap.xml');
    });
});
