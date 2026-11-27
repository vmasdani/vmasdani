import { describe, expect, it } from 'vitest';
import { filterPosts, parsePost, publishedPosts, slugFromFilename, toSummary } from './blog';

const fixture =
    '---\ntitle: "Fixture Sample"\ndate: 2020-01-01\ntags: [test]\ninfographic:\n    - "🔍 Finding the needle"\n    - Summarizing everything long\n---\n\nHello **world** from a fixture.\n';

describe('blog', () => {
    it('derives slugs from filenames without the date prefix', () => {
        expect(slugFromFilename('blog/2026-09-09-03-llms-dos-and-donts.md')).toBe('llms-dos-and-donts');
        expect(slugFromFilename('2026-09-13-solve-the-problem.md')).toBe('solve-the-problem');
    });

    it('parses front matter, body, excerpt and infographic', () => {
        const post = parsePost('2020-01-01-99-fixturesample.md', fixture);

        expect(post.slug).toBe('fixturesample');
        expect(post.title).toBe('Fixture Sample');
        expect(post.date).toBe('2020-01-01');
        expect(post.formattedDate).toBe('January 1, 2020');
        expect(post.tags).toEqual(['test']);
        expect(post.html).toContain('<strong>world</strong>');
        expect(post.excerpt).toBe('Hello world from a fixture.');
        expect(post.infographic).toEqual([
            { emoji: '🔍', label: 'Finding the needle' },
            { emoji: '', label: 'Summarizing everything long' },
        ]);
        expect(post.emoji).not.toBe('');
        expect(post.guide).toBeNull();
    });

    it('falls back to the filename for title and date', () => {
        const post = parsePost('2021-05-06-hello-there.md', 'Just text.');

        expect(post.title).toBe('Hello There');
        expect(post.date).toBe('2021-05-06');
        expect(post.description).toBe('Just text.');
    });

    it('omits drafts and sorts newest first', () => {
        const posts = publishedPosts({
            'a/2020-01-01-old.md': '---\ntitle: Old\n---\nOld.',
            'a/2024-01-01-new.md': '---\ntitle: New\n---\nNew.',
            'a/2025-01-01-hidden.md': '---\ntitle: Hidden\ndraft: true\n---\nSecret.',
        });

        expect(posts.map((post) => post.slug)).toEqual(['new', 'old']);
    });

    it('keeps the body out of listing summaries', () => {
        const summary = toSummary(parsePost('2020-01-01-x.md', fixture));

        expect(summary).not.toHaveProperty('html');
        expect(summary).not.toHaveProperty('guide');
        expect(summary.excerpt).toBe('Hello world from a fixture.');
    });

    it('filters posts by title or description', () => {
        const posts = [
            { title: 'Systems thinking', description: 'Loops' },
            { title: 'Other', description: 'About LLMs' },
        ];

        expect(filterPosts(posts, 'llm')).toEqual([posts[1]]);
        expect(filterPosts(posts, '  ')).toEqual(posts);
    });

    it('parses a structured guide from front matter', () => {
        const post = parsePost(
            'x.md',
            '---\ntitle: G\nguide:\n    title: T\n    subtitle: S\n    columns:\n        - tone: do\n          title: Always\n          subtitle: Yes\n          items:\n              - icon: "🔍"\n                title: Find\n                body: Search.\n    mentalModel: []\n    motto: M\n---\nBody.',
        );

        expect(post.guide?.columns[0].items[0].title).toBe('Find');
        expect(post.guide?.motto).toBe('M');
    });
});
