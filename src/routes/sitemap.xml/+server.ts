import { portfolioDemos } from '#lib/portfolio.ts';
import { getPosts } from '#lib/posts.server.ts';
import { site } from '#lib/site.ts';
import { sitemapEntries, sitemapXml } from '#lib/sitemap.ts';
import { tools } from '#lib/tools.ts';

export const prerender = true;

export async function GET() {
    const body = sitemapXml(
        sitemapEntries(
            site.url,
            await getPosts(),
            tools.map((tool) => tool.slug),
            portfolioDemos.map((demo) => demo.slug),
        ),
    );

    return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=UTF-8' } });
}
