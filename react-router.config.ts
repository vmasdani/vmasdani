import type { Config } from '@react-router/dev/config';
import { readdirSync, readFileSync } from 'node:fs';
import { publishedPosts } from './app/lib/blog';

const blogDirectory = new URL('./blog/', import.meta.url);

/** Raw Markdown keyed by filename, read once so prerender knows every post slug. */
function blogFiles(): Record<string, string> {
    return Object.fromEntries(
        readdirSync(blogDirectory)
            .filter((file) => file.endsWith('.md'))
            .map((file) => [file, readFileSync(new URL(file, blogDirectory), 'utf8')]),
    );
}

/**
 * Fully static build: no server runtime. Every page (including each post and
 * the crawler files) is prerendered to build/client, which is deployed as an
 * assets-only Cloudflare Worker.
 */
export default {
    appDirectory: 'app',
    ssr: false,
    async prerender({ getStaticPaths }) {
        const postPaths = publishedPosts(blogFiles()).map((post) => `/blog/${post.slug}`);

        return [...getStaticPaths(), ...postPaths, '/404'];
    },
} satisfies Config;
