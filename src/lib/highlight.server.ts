import { createHighlighter, type Highlighter } from 'shiki';

/**
 * Build-time syntax highlighting for blog code blocks. lib/markdown.ts emits
 * escaped `<pre><code class="language-x">` blocks; this swaps them for Shiki
 * output with both a light and a dark palette as CSS variables (app.css picks
 * one based on the .dark class). Runs only in prerender loaders, so Shiki never
 * reaches the client bundle. Unknown languages stay as plain escaped code.
 */
const LANGUAGES = [
    'ts',
    'tsx',
    'js',
    'jsx',
    'json',
    'jsonc',
    'sh',
    'bash',
    'sql',
    'yaml',
    'toml',
    'html',
    'css',
    'nginx',
    'rust',
    'python',
    'go',
    'php',
];
const THEMES = { light: 'github-light', dark: 'github-dark' } as const;

let highlighter: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
    highlighter ??= createHighlighter({ themes: Object.values(THEMES), langs: LANGUAGES });

    return highlighter;
}

function unescapeHtml(text: string): string {
    return text
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&amp;/g, '&');
}

export async function highlightCodeBlocks(html: string): Promise<string> {
    if (!html.includes('<pre><code class="language-')) {
        return html;
    }

    const shiki = await getHighlighter();
    const loaded = new Set(shiki.getLoadedLanguages());

    return html.replace(/<pre><code class="language-([^"]+)">([\s\S]*?)<\/code><\/pre>/g, (block, language: string, code: string) => {
        if (!loaded.has(language)) {
            return block;
        }

        return shiki.codeToHtml(unescapeHtml(code), { lang: language, themes: THEMES, defaultColor: false });
    });
}
