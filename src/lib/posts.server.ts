import { publishedPosts, type Post } from './blog';
import { highlightCodeBlocks } from './highlight.server';

/**
 * The /blog Markdown files, inlined by Vite at build time. Only route loaders
 * import this (the .server suffix keeps it out of the client bundle), and with
 * `ssr: false` loaders run during prerender, so posts ship as static HTML with
 * their code blocks already syntax highlighted.
 */
const files = import.meta.glob('/blog/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

let cache: Promise<Post[]> | null = null;

export function getPosts(): Promise<Post[]> {
    cache ??= Promise.all(publishedPosts(files).map(async (post) => ({ ...post, html: await highlightCodeBlocks(post.html) })));

    return cache;
}

export async function findPost(slug: string): Promise<Post | null> {
    return (await getPosts()).find((post) => post.slug === slug) ?? null;
}
