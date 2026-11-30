import { describe, expect, it } from 'vitest';
import { renderInline, renderMarkdown, splitFrontMatter } from './markdown';

describe('markdown', () => {
    it('splits front matter from the body', () => {
        expect(splitFrontMatter('---\ntitle: Hello\n---\n# Body')).toEqual(['title: Hello', '# Body']);
        expect(splitFrontMatter('# No front matter')).toEqual(['', '# No front matter']);
    });

    it('renders headings, emphasis and lists', () => {
        const html = renderMarkdown('# Title\n\nSome **bold**, *italic* and `code`.\n\n- one\n- two\n\n1. first\n2. second');

        expect(html).toContain('<h1>Title</h1>');
        expect(html).toContain('<strong>bold</strong>');
        expect(html).toContain('<em>italic</em>');
        expect(html).toContain('<code>code</code>');
        expect(html).toContain('<ul><li>one</li><li>two</li></ul>');
        expect(html).toContain('<ol><li>first</li><li>second</li></ol>');
    });

    it('renders fenced code blocks with an optional language', () => {
        expect(renderMarkdown("```php\n<?php echo 'hi';\n```")).toContain('<pre><code class="language-php">&lt;?php');
    });

    it('escapes raw html to prevent script injection', () => {
        const html = renderMarkdown('<script>alert("xss")</script>');

        expect(html).not.toContain('<script>');
        expect(html).toContain('&lt;script&gt;');
    });

    it('renders links and images', () => {
        const html = renderMarkdown('[Site](https://example.com) ![Logo](/logo.png)');

        expect(html).toContain('<a href="https://example.com" rel="noopener noreferrer">Site</a>');
        expect(html).toContain('<img src="/logo.png" alt="Logo">');
    });

    it('drops dangerous javascript link schemes', () => {
        expect(renderInline('[click](javascript:alert(1))')).not.toContain('javascript:');
    });

    it('renders blockquotes and tables', () => {
        expect(renderMarkdown('> quoted')).toBe('<blockquote><p>quoted</p></blockquote>');

        const table = renderMarkdown('| a | b |\n|---|--:|\n| 1 | 2 |');
        expect(table).toContain('<th>a</th>');
        expect(table).toContain('<td style="text-align:right">2</td>');
    });
});
