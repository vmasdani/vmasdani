/**
 * Crawler files (robots.txt, sitemap.xml, sitemap.txt), generated at build
 * time from the same post, tool and portfolio sources the site renders from.
 */

export interface SitemapEntry {
    loc: string;
    lastmod: string | null;
    changefreq: 'weekly' | 'monthly';
    priority: string;
}

export function sitemapEntries(
    baseUrl: string,
    posts: { slug: string; date: string }[],
    toolSlugs: string[],
    demoSlugs: string[] = [],
): SitemapEntry[] {
    const url = (path: string) => `${baseUrl}${path}`;

    return [
        { loc: url('/'), lastmod: null, changefreq: 'weekly', priority: '1.0' },
        { loc: url('/portfolio'), lastmod: null, changefreq: 'monthly', priority: '0.9' },
        ...demoSlugs.map((slug): SitemapEntry => ({ loc: url(`/portfolio/${slug}`), lastmod: null, changefreq: 'monthly', priority: '0.7' })),
        { loc: url('/blog'), lastmod: null, changefreq: 'weekly', priority: '0.8' },
        ...posts.map((post): SitemapEntry => ({ loc: url(`/blog/${post.slug}`), lastmod: post.date, changefreq: 'monthly', priority: '0.7' })),
        { loc: url('/tools'), lastmod: null, changefreq: 'weekly', priority: '0.8' },
        ...toolSlugs.map((slug): SitemapEntry => ({ loc: url(`/tools/${slug}`), lastmod: null, changefreq: 'monthly', priority: '0.6' })),
    ];
}

function escapeXml(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function sitemapXml(entries: SitemapEntry[]): string {
    const urls = entries
        .map((entry) =>
            [
                '  <url>',
                `    <loc>${escapeXml(entry.loc)}</loc>`,
                entry.lastmod ? `    <lastmod>${entry.lastmod}</lastmod>` : null,
                `    <changefreq>${entry.changefreq}</changefreq>`,
                `    <priority>${entry.priority}</priority>`,
                '  </url>',
            ]
                .filter((line) => line !== null)
                .join('\n'),
        )
        .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function sitemapTxt(entries: SitemapEntry[]): string {
    return `${entries.map((entry) => entry.loc).join('\n')}\n`;
}

export function robotsTxt(baseUrl: string): string {
    return ['User-agent: *', 'Allow: /', '', `Sitemap: ${baseUrl}/sitemap.xml`, ''].join('\n');
}
