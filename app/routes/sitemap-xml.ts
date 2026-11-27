import { getPosts } from '@/lib/posts.server';
import { site } from '@/lib/site';
import { sitemapEntries, sitemapXml } from '@/lib/sitemap';
import { tools } from '@/lib/tools';

export async function loader() {
    const posts = await getPosts();
    const body = sitemapXml(
        sitemapEntries(
            site.url,
            posts,
            tools.map((tool) => tool.slug),
        ),
    );

    return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=UTF-8' } });
}
