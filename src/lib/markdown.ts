/**
 * A small, dependency-free Markdown renderer for the blog.
 *
 * Everything the source contains is HTML-escaped before any Markdown syntax is
 * applied, so raw HTML and dangerous link schemes can never reach the browser.
 * Supports the subset the blog needs: headings, emphasis, inline code, fenced
 * code blocks, links, images, lists, blockquotes, tables and horizontal rules.
 * Runs at build time (prerender), so the output ships as static HTML.
 */

const BLOCK_START = /^(#{1,6}\s|>|```|[-*+]\s|\d+\.\s|(\*{3,}|-{3,}|_{3,})$)/;

export function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

/** Split leading `---` front matter from the body. */
export function splitFrontMatter(document: string): [string, string] {
    const clean = document.replace(/^\uFEFF/, '');
    const match = clean.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);

    return match ? [match[1], match[2]] : ['', clean];
}

/** Render a Markdown body (without front matter) to HTML. */
export function renderMarkdown(markdown: string): string {
    const lines = markdown.split(/\r\n|\r|\n/);
    const html: string[] = [];
    let index = 0;

    while (index < lines.length) {
        const trimmed = lines[index].trim();

        if (trimmed === '') {
            index++;
            continue;
        }

        const fence = trimmed.match(/^```(.*)$/);
        if (fence) {
            const language = fence[1].trim();
            const buffer: string[] = [];
            index++;

            while (index < lines.length && !/^```\s*$/.test(lines[index].trim())) {
                buffer.push(lines[index]);
                index++;
            }

            index++;
            html.push(codeBlock(buffer.join('\n'), language));
            continue;
        }

        const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
        if (heading) {
            const level = heading[1].length;
            html.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`);
            index++;
            continue;
        }

        if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
            html.push('<hr>');
            index++;
            continue;
        }

        if (trimmed.startsWith('>')) {
            const buffer: string[] = [];

            while (index < lines.length && lines[index].trim().startsWith('>')) {
                buffer.push(lines[index].trim().replace(/^>\s?/, ''));
                index++;
            }

            html.push(`<blockquote>${renderMarkdown(buffer.join('\n'))}</blockquote>`);
            continue;
        }

        if (trimmed.includes('|') && index + 1 < lines.length && isTableSeparator(lines[index + 1].trim())) {
            const table = [trimmed, lines[index + 1].trim()];
            index += 2;

            while (index < lines.length && lines[index].trim().includes('|') && lines[index].trim() !== '') {
                table.push(lines[index].trim());
                index++;
            }

            html.push(renderTable(table));
            continue;
        }

        if (/^[-*+]\s+/.test(trimmed)) {
            html.push(`<ul>${collectItems(lines, index, /^[-*+]\s+(.*)$/, (next) => (index = next))}</ul>`);
            continue;
        }

        if (/^\d+\.\s+/.test(trimmed)) {
            html.push(`<ol>${collectItems(lines, index, /^\d+\.\s+(.*)$/, (next) => (index = next))}</ol>`);
            continue;
        }

        const buffer: string[] = [];

        while (index < lines.length) {
            const current = lines[index].trim();

            if (current === '' || BLOCK_START.test(current)) {
                break;
            }

            buffer.push(current);
            index++;
        }

        if (buffer.length > 0) {
            html.push(`<p>${renderInline(buffer.join(' '))}</p>`);
        }
    }

    return html.join('\n');
}

function collectItems(lines: string[], start: number, pattern: RegExp, advance: (next: number) => void): string {
    const items: string[] = [];
    let index = start;
    let match: RegExpMatchArray | null;

    while (index < lines.length && (match = lines[index].trim().match(pattern))) {
        items.push(`<li>${renderInline(match[1])}</li>`);
        index++;
    }

    advance(index);

    return items.join('');
}

/** Render inline Markdown to HTML, escaping anything unsafe first. */
export function renderInline(text: string): string {
    let escaped = escapeHtml(text);

    escaped = escaped.replace(
        /!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\s*\)/g,
        (whole, alt: string, rawUrl: string, title?: string) => {
            const url = sanitizeUrl(rawUrl);

            if (url === '') {
                return whole;
            }

            return `<img src="${url}" alt="${alt}"${title ? ` title="${title}"` : ''}>`;
        },
    );

    escaped = escaped.replace(
        /\[([^\]]+)\]\(\s*([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\s*\)/g,
        (_whole, label: string, rawUrl: string, title?: string) => {
            const url = sanitizeUrl(rawUrl);

            if (url === '') {
                return label;
            }

            const rel = /^https?:\/\//i.test(url) ? ' rel="noopener noreferrer"' : '';

            return `<a href="${url}"${title ? ` title="${title}"` : ''}${rel}>${label}</a>`;
        },
    );

    return escaped
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/__([^_]+)__/g, '<strong>$1</strong>')
        .replace(/(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])/g, '<em>$1</em>')
        .replace(/(?<![\w_])_([^_\s][^_]*?)_(?![\w_])/g, '<em>$1</em>')
        .replace(/~~([^~]+)~~/g, '<del>$1</del>');
}

function codeBlock(code: string, language: string): string {
    const className = language !== '' ? ` class="language-${escapeHtml(language)}"` : '';

    return `<pre><code${className}>${escapeHtml(code)}</code></pre>`;
}

/** Allow only benign link schemes; explicit other schemes are dropped. */
export function sanitizeUrl(url: string): string {
    const trimmed = url.trim();

    if (/^(https?:|mailto:|tel:|\/|#|\.)/i.test(trimmed)) {
        return trimmed;
    }

    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
        return '';
    }

    return trimmed;
}

function isTableSeparator(line: string): boolean {
    return /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/.test(line.trim());
}

function tableRow(row: string): string[] {
    return row
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell) => (cell.trim() === '' ? '' : renderInline(cell.trim())));
}

function columnAlignment(cell: string): string {
    const trimmed = cell.trim();

    if (trimmed.startsWith(':') && trimmed.endsWith(':')) {
        return 'center';
    }

    if (trimmed.endsWith(':')) {
        return 'right';
    }

    return '';
}

function alignmentStyle(alignment: string | undefined): string {
    return alignment ? ` style="text-align:${alignment}"` : '';
}

function renderTable(lines: string[]): string {
    const header = tableRow(lines[0]);
    const alignments = lines[1].trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(columnAlignment);

    let html = '<table><thead><tr>';
    header.forEach((cell, column) => (html += `<th${alignmentStyle(alignments[column])}>${cell}</th>`));
    html += '</tr></thead><tbody>';

    for (const row of lines.slice(2)) {
        html += '<tr>';
        tableRow(row).forEach((cell, column) => (html += `<td${alignmentStyle(alignments[column])}>${cell}</td>`));
        html += '</tr>';
    }

    return `${html}</tbody></table>`;
}
