import { findPost, getPosts } from '#lib/posts.server.ts';
import { error } from '@sveltejs/kit';

/** Every published post slug, so prerender writes one HTML file per post. */
export async function entries() {
    return (await getPosts()).map((post) => ({ slug: post.slug }));
}

export async function load({ params }) {
    const post = await findPost(params.slug);

    if (!post) {
        error(404, 'Post not found');
    }

    // Poster-style guides need the wider column.
    return { post, wide: post.guide !== null };
}
