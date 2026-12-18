import type { Row } from '@tanstack/table-core';

/**
 * Pure helpers behind the demos' data table: CSV export, the numbered
 * pagination window and the faceted (multi-select) column filter.
 */

export const PAGE_SIZES = [10, 25, 50, 100] as const;

/** One CSV cell: quoted when it holds a separator, quote or line break. */
function csvCell(value: string | number | boolean | null | undefined): string {
    const text = value === null || value === undefined ? '' : String(value);

    return /[",\r\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** RFC 4180 CSV with CRLF line endings, as spreadsheets expect. */
export function toCsv(header: string[], rows: (string | number | boolean | null | undefined)[][]): string {
    return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export type PageSlot = number | 'gap';

/**
 * Page buttons for `pageCount` pages around the current `pageIndex`
 * (0-based): always the first and last page, `radius` pages either side,
 * and 'gap' for skipped runs. A gap never hides a single page.
 */
export function pageWindow(pageIndex: number, pageCount: number, radius = 1): PageSlot[] {
    if (pageCount <= 0) {
        return [];
    }

    const keep = new Set<number>([0, pageCount - 1]);

    for (let i = pageIndex - radius; i <= pageIndex + radius; i++) {
        if (i >= 0 && i < pageCount) {
            keep.add(i);
        }
    }

    const sorted = [...keep].sort((a, b) => a - b);
    const slots: PageSlot[] = [];

    sorted.forEach((page, i) => {
        const previous = sorted[i - 1];

        if (previous !== undefined && page - previous === 2) {
            slots.push(previous + 1);
        } else if (previous !== undefined && page - previous > 2) {
            slots.push('gap');
        }

        slots.push(page);
    });

    return slots;
}

/** "Showing 11–20 of 156" range, 1-based and inclusive; zero rows shows 0–0. */
export function pageRange(pageIndex: number, pageSize: number, total: number): { from: number; to: number } {
    if (total === 0) {
        return { from: 0, to: 0 };
    }

    const from = pageIndex * pageSize + 1;

    return { from, to: Math.min(total, from + pageSize - 1) };
}

/** Column filter for faceted filters: keep rows whose value is one of the selected values. */
export function facetFilter<TData>(row: Row<TData>, columnId: string, selected: string[] | undefined): boolean {
    return !selected || selected.length === 0 || selected.includes(String(row.getValue(columnId)));
}

/**
 * Score for command lists: 1 when every word of the search appears in the
 * item's value or keywords (case-insensitive, any order), else 0. Stricter
 * than fuzzy matching, so "booth" never matches "ATM frame repair, Bekasi branch".
 */
export function wordMatch(value: string, search: string, keywords: string[] = []): number {
    const haystack = `${value} ${keywords.join(' ')}`.toLowerCase();
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);

    return words.every((word) => haystack.includes(word)) ? 1 : 0;
}
