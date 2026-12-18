import { toSummary } from '#lib/blog.ts';
import { findPost, getPosts } from '#lib/posts.server.ts';

/** The featured "welcome" post plus every other post as map cards. Runs at prerender time. */
export async function load() {
    const allPosts = await getPosts();
    const featured = (await findPost('welcome')) ?? allPosts[0] ?? null;

    return {
        post: featured ? { slug: featured.slug, title: featured.title, html: featured.html } : null,
        posts: allPosts.filter((post) => post.slug !== featured?.slug).map(toSummary),
    };
}
