import {
    canTransition,
    createTransaction,
    demoQrPayload,
    feeFor,
    filterTransactions,
    netAmount,
    secondsLeft,
    seedTransactions,
    settlementBatches,
    summarize,
    transition,
} from '#lib/portfolio/payments.ts';
import { describe, expect, it } from 'vitest';

const NOW = new Date('2026-12-18T12:00:00.000Z');

describe('fees', () => {
    it('applies per-method MDR', () => {
        expect(feeFor('qris', 100_000)).toBe(700);
        expect(feeFor('va', 1_000_000)).toBe(4_000);
        expect(feeFor('ewallet', 100_000)).toBe(1_500);
        expect(feeFor('card', 100_000)).toBe(4_900);
    });
});

describe('status machine', () => {
    const tx = createTransaction('m', 'qris', 50_000, NOW, 1);

    it('creates a pending transaction with an expiry', () => {
        expect(tx).toMatchObject({ ref: 'PG-000001', status: 'pending', fee: 350 });
        expect(secondsLeft(tx, NOW)).toBe(15 * 60);
        expect(secondsLeft(tx, new Date(NOW.getTime() + 3_600_000))).toBe(0);
        expect(() => createTransaction('m', 'qris', 500, NOW, 2)).toThrow(/Minimum/);
    });

    it('allows only valid transitions', () => {
        const paid = transition(tx, 'pay', NOW.toISOString());

        expect(paid.status).toBe('paid');
        expect(paid.paidAt).toBe(NOW.toISOString());
        expect(netAmount(paid)).toBe(49_650);
        expect(transition(paid, 'refund', NOW.toISOString()).status).toBe('refunded');
        expect(netAmount(transition(paid, 'refund', NOW.toISOString()))).toBe(-350);
        expect(() => transition(paid, 'expire', NOW.toISOString())).toThrow();
        expect(canTransition('expired', 'pay')).toBe(false);
    });

    it('never produces a payable EMVCo payload', () => {
        const payload = demoQrPayload(tx);

        expect(payload.startsWith('000201')).toBe(false);
        expect(payload).toContain('DEMO-ONLY');
    });
});

describe('reports', () => {
    const list = seedTransactions(NOW);

    it('seeds a deterministic, mixed history', () => {
        expect(seedTransactions(NOW)).toEqual(list);
        expect(list).toHaveLength(120);
        expect(new Set(list.map((tx) => tx.status)).size).toBeGreaterThanOrEqual(3);
    });

    it('filters and summarizes', () => {
        const qris = filterTransactions(list, { method: 'qris' });

        expect(qris.every((tx) => tx.method === 'qris')).toBe(true);
        expect(filterTransactions(list, { query: list[0].ref })).toEqual([list[0]]);

        const summary = summarize(list);
        expect(summary.count).toBe(120);
        expect(summary.gross).toBe(Object.values(summary.byMethod).reduce((a, b) => a + b, 0));
        expect(summary.successRate).toBeGreaterThan(0.5);
        expect(summary.net).toBe(list.reduce((n, tx) => n + netAmount(tx), 0));
    });

    it('batches paid transactions per merchant at D+1', () => {
        const batches = settlementBatches(list, NOW);
        const paid = list.filter((tx) => tx.status === 'paid');

        expect(batches.reduce((n, b) => n + b.count, 0)).toBe(paid.length);
        expect(batches.every((b) => b.net === b.gross - b.fees)).toBe(true);
        expect(batches.some((b) => b.status === 'scheduled')).toBe(true);
        expect(batches.some((b) => b.status === 'settled')).toBe(true);
    });
});
