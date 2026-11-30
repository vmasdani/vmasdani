import { describe, expect, it } from 'vitest';
import { highlightCodeBlocks } from './highlight.server';
import { renderMarkdown } from './markdown';

describe('highlightCodeBlocks', () => {
    it('highlights known languages with light and dark colours', async () => {
        const html = await highlightCodeBlocks(renderMarkdown("```ts\nconst a = '<b>';\n```"));

        expect(html).toContain('class="shiki');
        expect(html).toContain('--shiki-light:');
        expect(html).toContain('--shiki-dark:');
        expect(html).toContain('&#x3C;b>');
        expect(html).not.toContain('<b>');
    });

    it('leaves unknown languages and plain blocks untouched', async () => {
        const source = renderMarkdown('```text\na < b\n```\n\n```\nplain\n```');

        expect(await highlightCodeBlocks(source)).toBe(source);
    });
});
