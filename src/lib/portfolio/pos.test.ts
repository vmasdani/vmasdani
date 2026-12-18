import {
    addToCart,
    cartLines,
    changeDue,
    checkout,
    computeTotals,
    demoProducts,
    quickTenders,
    receiptText,
    seedHistory,
    setQty,
    shiftSummary,
    type Shift,
} from '#lib/portfolio/pos.ts';
import { describe, expect, it } from 'vitest';

const AT = '2026-12-18T10:30:00.000Z';
const shift: Shift = { id: 's1', cashier: 'Demo', openedAt: AT, openingCash: 200_000 };

describe('cart', () => {
    it('adds, merges, sets and removes lines', () => {
        let cart = addToCart([], 'kopi-susu');
        cart = addToCart(cart, 'kopi-susu', 2);
        cart = addToCart(cart, 'nasgor');

        expect(cart).toEqual([
            { productId: 'kopi-susu', qty: 3 },
            { productId: 'nasgor', qty: 1 },
        ]);
        expect(setQty(cart, 'nasgor', 0)).toEqual([{ productId: 'kopi-susu', qty: 3 }]);
        expect(cartLines([{ productId: 'missing', qty: 1 }], demoProducts)).toEqual([]);
    });
});

describe('totals', () => {
    const lines = [
        { name: 'A', price: 18_000, qty: 2 },
        { name: 'B', price: 28_000, qty: 1 },
    ];

    it('applies discount then PPN 11%', () => {
        expect(computeTotals(lines)).toEqual({ subtotal: 64_000, discount: 0, tax: 7_040, total: 71_040, items: 3 });
        expect(computeTotals(lines, { type: 'percent', value: 10 })).toMatchObject({ discount: 6_400, tax: 6_336, total: 63_936 });
        expect(computeTotals(lines, { type: 'amount', value: 100_000 })).toMatchObject({ discount: 64_000, tax: 0, total: 0 });
    });

    it('computes change and quick tenders', () => {
        expect(changeDue(71_040, 100_000)).toBe(28_960);
        expect(() => changeDue(71_040, 50_000)).toThrow(/short/);
        expect(quickTenders(71_040)).toEqual([71_040, 72_000, 75_000, 80_000, 100_000]);
        expect(quickTenders(0)).toEqual([]);
    });
});

describe('checkout and shift', () => {
    it('sells, reconciles cash and prints a 32-column receipt', () => {
        const cash = checkout({
            cart: [{ productId: 'kopi-susu', qty: 2 }],
            products: demoProducts,
            discount: null,
            tender: 'cash',
            paid: 50_000,
            shift,
            seq: 1,
            at: AT,
        });
        const qr = checkout({
            cart: [{ productId: 'nasgor', qty: 1 }],
            products: demoProducts,
            discount: null,
            tender: 'qr',
            paid: 0,
            shift,
            seq: 2,
            at: AT,
        });

        expect(cash.totals.total).toBe(39_960);
        expect(cash.change).toBe(10_040);
        expect(qr.paid).toBe(qr.totals.total);

        const summary = shiftSummary({ ...shift, countedCash: 239_000 }, [cash, qr]);
        expect(summary).toMatchObject({ count: 2, cashSales: 39_960, qrSales: 31_080, expectedCash: 239_960, variance: -960 });

        const receipt = receiptText(cash, { name: 'Kedai Demo', address: 'Jakarta' });
        expect(receipt.split('\n').every((line) => line.length <= 32)).toBe(true);
        expect(receipt).toContain('TRX-00001');
        expect(receipt).toMatch(/TOTAL\s+39\.960/);
    });

    it('refuses an empty cart or a closed shift', () => {
        const base = { products: demoProducts, discount: null, tender: 'cash' as const, paid: 0, seq: 1, at: AT };

        expect(() => checkout({ ...base, cart: [], shift })).toThrow(/empty/);
        expect(() => checkout({ ...base, cart: [{ productId: 'air', qty: 1 }], shift: { ...shift, closedAt: AT } })).toThrow(/shift/);
    });
});

describe('history', () => {
    it('seeds closed shifts with reconciled sales, newest first', () => {
        const now = new Date('2026-12-18T10:00:00Z');
        const { shifts, sales, seq } = seedHistory(now);

        expect(shifts).toHaveLength(14);
        expect(seq).toBe(sales.length);
        expect(sales.length).toBeGreaterThan(14 * 25);
        expect(sales[0].at > sales[sales.length - 1].at).toBe(true);
        expect(new Set(sales.map((s) => s.id)).size).toBe(sales.length);
        expect(new Set(sales.map((s) => s.tender))).toEqual(new Set(['cash', 'qr']));

        for (const shift of shifts) {
            const summary = shiftSummary(shift, sales);

            expect(summary.count).toBeGreaterThan(0);
            expect(Math.abs(summary.variance ?? 99_999)).toBeLessThanOrEqual(5_000);
        }

        expect(seedHistory(now).sales.map((s) => s.totals.total)).toEqual(sales.map((s) => s.totals.total));
    });
});
