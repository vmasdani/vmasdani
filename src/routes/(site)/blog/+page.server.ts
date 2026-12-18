import { toSummary } from '#lib/blog.ts';
import { getPosts } from '#lib/posts.server.ts';

/** Every published post summary; filtering happens in the browser via ?q=. */
export async function load() {
    return { posts: (await getPosts()).map(toSummary) };
}
