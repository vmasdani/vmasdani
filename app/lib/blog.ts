import { parse as parseYaml } from 'yaml';
import { emojiForPost } from './emoji';
import { renderMarkdown, splitFrontMatter } from './markdown';

/**
 * Blog posts are Markdown files in /blog with YAML front matter. They are
 * parsed at build time (React Router prerender), so the site ships as static
 * HTML with no server behind it.
 */

export interface InfographicPoint {
    emoji: string;
    label: string;
}

export type GuideTone = 'do' | 'context' | 'dont';

export interface GuideItem {
    icon: string;
    title: string;
    body: string;
    /** A bold follow-up line, e.g. "Not a replacement for a medical professional." */
    emphasis?: string;
    pointsLabel?: string;
    points?: string[];
    note?: { label: string; text: string };
    /** The coloured takeaway closing the card. */
    tip?: string;
}

export interface GuideColumn {
    tone: GuideTone;
    title: string;
    subtitle: string;
    items: GuideItem[];
}

/** A structured, poster-style infographic declared in a post's `guide:` front matter. */
export interface Guide {
    title: string;
    subtitle: string;
    columns: GuideColumn[];
    mentalModel: { icon: string; text: string }[];
    motto: string;
}

export interface PostSummary {
    slug: string;
    title: string;
    emoji: string;
    description: string;
    excerpt: string;
    date: string;
    formattedDate: string;
    readingTime: number;
    tags: string[];
    infographic: InfographicPoint[];
    draft: boolean;
}

export interface Post extends PostSummary {
    html: string;
    guide: Guide | null;
}

/** Derive a URL slug from a filename, ignoring any date/number prefix. */
export function slugFromFilename(file: string): string {
    const name = (file.split('/').pop() ?? file).replace(/\.md$/i, '');
    const withoutDate = name.replace(/^\d{4}-\d{2}-\d{2}(-\d+)?-?/, '');

    return slugify(withoutDate) || slugify(name);
}

function slugify(value: string): string {
    return value
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function stripTags(html: string): string {
    return html
        .replace(/<[^>]*>/g, '')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

function limit(text: string, length: number): string {
    return text.length <= length ? text : `${text.slice(0, length).trimEnd()}...`;
}

function normalizeTags(tags: unknown): string[] {
    const list = typeof tags === 'string' ? tags.split(/[,;]/) : Array.isArray(tags) ? tags : [];

    return list.map((tag) => (typeof tag === 'string' || typeof tag === 'number' ? String(tag).trim() : '')).filter((tag) => tag !== '');
}

/** Turn `"🔍 Finding the needle"` lines into emoji/label points. */
export function normalizeInfographic(items: unknown): InfographicPoint[] {
    if (!Array.isArray(items)) {
        return [];
    }

    return items
        .map((item) => String(item ?? '').trim())
        .filter((item) => item !== '')
        .map((item) => {
            const match = item.match(/^(\S+)\s+(.*)$/u);

            if (match && !/[\p{L}\p{N}]/u.test(match[1])) {
                return { emoji: match[1], label: match[2].trim() };
            }

            return { emoji: '', label: item };
        });
}

function resolveDate(front: Record<string, unknown>, filename: string): string {
    const fromFront = typeof front.date === 'string' ? front.date.match(/^\d{4}-\d{2}-\d{2}/) : null;
    const fromFile = (filename.split('/').pop() ?? '').match(/^\d{4}-\d{2}-\d{2}/);

    return fromFront?.[0] ?? fromFile?.[0] ?? new Date().toISOString().slice(0, 10);
}

export function formatDate(date: string): string {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

function readingTime(html: string): number {
    const words = stripTags(html).match(/[A-Za-z'-]+/g)?.length ?? 0;

    return Math.max(1, Math.ceil(words / 200));
}

function titleFromFilename(filename: string): string {
    return slugFromFilename(filename)
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/** Parse one Markdown post file into its metadata and rendered HTML. */
export function parsePost(filename: string, contents: string): Post {
    const [frontMatter, body] = splitFrontMatter(contents);
    const parsedFront: unknown = frontMatter.trim() === '' ? {} : parseYaml(frontMatter);
    const front = (parsedFront && typeof parsedFront === 'object' ? parsedFront : {}) as Record<string, unknown>;

    const html = renderMarkdown(body).trim();
    const title = typeof front.title === 'string' ? front.title : titleFromFilename(filename);
    const tags = normalizeTags(front.tags);
    const date = resolveDate(front, filename);
    const paragraph = html.match(/<p>([\s\S]*?)<\/p>/);

    return {
        slug: slugFromFilename(filename),
        title,
        emoji: emojiForPost({ title, tags, html }),
        description: typeof front.description === 'string' ? front.description : limit(stripTags(html).trim(), 160),
        excerpt: paragraph ? limit(stripTags(paragraph[1]).trim(), 240) : '',
        date,
        formattedDate: formatDate(date),
        readingTime: readingTime(html),
        tags,
        infographic: normalizeInfographic(front.infographic),
        draft: front.draft === true,
        html,
        guide: front.guide && typeof front.guide === 'object' ? (front.guide as Guide) : null,
    };
}

/** Every published (non-draft) post, newest first. Keys are file paths, values raw Markdown. */
export function publishedPosts(files: Record<string, string>): Post[] {
    return Object.entries(files)
        .map(([file, contents]) => parsePost(file, contents))
        .filter((post) => !post.draft)
        .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

/** Listing metadata without the rendered body. */
export function toSummary(post: Post): PostSummary {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { html, guide, ...summary } = post;

    return summary;
}

/** Case-insensitive title/description filter used by the blog search box. */
export function filterPosts<T extends Pick<PostSummary, 'title' | 'description'>>(posts: T[], search: string): T[] {
    const needle = search.trim().toLowerCase();

    if (needle === '') {
        return posts;
    }

    return posts.filter((post) => `${post.title}${post.description}`.toLowerCase().includes(needle));
}
