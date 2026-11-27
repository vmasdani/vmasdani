import { getPosts } from '@/lib/posts.server';
import { site } from '@/lib/site';
import { sitemapEntries, sitemapTxt } from '@/lib/sitemap';
import { tools } from '@/lib/tools';

export async function loader() {
    const posts = await getPosts();
    const body = sitemapTxt(
        sitemapEntries(
            site.url,
            posts,
            tools.map((tool) => tool.slug),
        ),
    );

    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=UTF-8' } });
}
