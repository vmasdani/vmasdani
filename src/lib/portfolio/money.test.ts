import { formatRupiah, formatRupiahShort, groupDigits, percentOf } from '#lib/portfolio/money.ts';
import { describe, expect, it } from 'vitest';

describe('money', () => {
    it('groups digits with dots', () => {
        expect(groupDigits(0)).toBe('0');
        expect(groupDigits(999)).toBe('999');
        expect(groupDigits(1234567)).toBe('1.234.567');
        expect(groupDigits(-12500)).toBe('-12.500');
    });

    it('formats rupiah', () => {
        expect(formatRupiah(12500)).toBe('Rp 12.500');
        expect(formatRupiah(-5000)).toBe('-Rp 5.000');
    });

    it('formats short amounts', () => {
        expect(formatRupiahShort(1_250_000)).toBe('Rp 1,3 jt');
        expect(formatRupiahShort(2_000_000_000)).toBe('Rp 2 M');
        expect(formatRupiahShort(15_000)).toBe('Rp 15 rb');
        expect(formatRupiahShort(500)).toBe('Rp 500');
    });

    it('takes whole-rupiah percentages', () => {
        expect(percentOf(10_000, 11)).toBe(1100);
        expect(percentOf(333, 0.7)).toBe(2);
    });
});
