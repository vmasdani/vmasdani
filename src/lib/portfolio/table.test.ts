import { facetFilter, pageRange, pageWindow, toCsv, wordMatch } from '#lib/portfolio/table.ts';
import type { Row } from '@tanstack/table-core';
import { describe, expect, it } from 'vitest';

describe('table helpers', () => {
    it('writes CSV with quoting and CRLF', () => {
        expect(
            toCsv(
                ['Name', 'Value'],
                [
                    ['Fence, gate', 1000],
                    ['Say "hi"', null],
                ],
            ),
        ).toBe('Name,Value\r\n"Fence, gate",1000\r\n"Say ""hi""",');
    });

    it('builds a pagination window with gaps', () => {
        expect(pageWindow(0, 1)).toEqual([0]);
        expect(pageWindow(0, 0)).toEqual([]);
        expect(pageWindow(0, 5)).toEqual([0, 1, 'gap', 4]);
        expect(pageWindow(2, 5)).toEqual([0, 1, 2, 3, 4]);
        expect(pageWindow(7, 16)).toEqual([0, 'gap', 6, 7, 8, 'gap', 15]);
        expect(pageWindow(15, 16)).toEqual([0, 'gap', 14, 15]);
    });

    it('computes the shown range', () => {
        expect(pageRange(0, 10, 156)).toEqual({ from: 1, to: 10 });
        expect(pageRange(15, 10, 156)).toEqual({ from: 151, to: 156 });
        expect(pageRange(0, 10, 0)).toEqual({ from: 0, to: 0 });
    });

    it('filters by selected facet values', () => {
        const row = { getValue: () => 'won' } as unknown as Row<unknown>;

        expect(facetFilter(row, 'tender', undefined)).toBe(true);
        expect(facetFilter(row, 'tender', [])).toBe(true);
        expect(facetFilter(row, 'tender', ['won', 'lost'])).toBe(true);
        expect(facetFilter(row, 'tender', ['lost'])).toBe(false);
    });

    it('matches every search word, in any order', () => {
        expect(wordMatch('c001 ATM frame repair, Bekasi branch', 'booth')).toBe(0);
        expect(wordMatch('c003 Showcase & exhibition booth, Bekasi', 'bekasi booth')).toBe(1);
        expect(wordMatch('c003 Showcase', 'contoh', ['Bank Nusa Contoh'])).toBe(1);
        expect(wordMatch('anything', '  ')).toBe(1);
    });
});
