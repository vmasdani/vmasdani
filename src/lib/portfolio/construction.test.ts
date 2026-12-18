import {
    billingSchedule,
    budgetByCategory,
    cashPosition,
    contractBreakdown,
    dueLabel,
    dueStatus,
    durationDays,
    generateProjects,
    paymentStatus,
    recap,
    scheduleHealth,
    seedPortfolio,
    seedProjects,
    stageForProgress,
    validateTerms,
} from '#lib/portfolio/construction.ts';
import { describe, expect, it } from 'vitest';

const [warehouse, clinic] = seedProjects();

describe('contract breakdown', () => {
    it('splits a PPN-inclusive contract and takes final PPh on the base', () => {
        const b = contractBreakdown(warehouse);

        expect(b.base).toBe(4_200_000_000);
        expect(b.ppn).toBe(462_000_000);
        expect(b.gross).toBe(4_662_000_000);
        expect(b.pph).toBe(111_300_000);
        expect(b.projectedCost).toBe(3_250_000_000);
        expect(b.projectedProfit).toBe(4_200_000_000 - 111_300_000 - 3_250_000_000);
        expect(b.ourProfit).toBe(b.projectedProfit);
    });

    it('adds PPN on top for exclusive contracts and shares joint profit', () => {
        const b = contractBreakdown(clinic);

        expect(b.base).toBe(1_850_000_000);
        expect(b.gross).toBe(1_850_000_000 + 203_500_000);
        expect(b.ourProfit).toBe(Math.round(b.projectedProfit * 0.6));
    });
});

describe('budget and billing', () => {
    it('groups budget by category with variance', () => {
        const material = budgetByCategory(warehouse.budget).find((row) => row.category === 'Material');

        expect(material).toMatchObject({ projected: 2_270_000_000, realized: 1_865_000_000, variance: 405_000_000 });
    });

    it('allocates billing terms exactly and unlocks them by progress', () => {
        const rows = billingSchedule(warehouse);

        expect(validateTerms(warehouse.terms)).toBeNull();
        expect(validateTerms([{ ...warehouse.terms[0], percent: 50 }])).toMatch(/50%/);
        expect(rows.reduce((n, r) => n + r.amount, 0)).toBe(4_662_000_000);
        expect(rows.map((r) => r.billable)).toEqual([false, false, false, false]);
        expect(
            billingSchedule(clinic)
                .filter((r) => r.billable)
                .map((r) => r.id),
        ).toEqual(['t3', 't4']);
    });

    it('computes cash position', () => {
        const cash = cashPosition(warehouse);

        expect(cash.received).toBe(Math.round(4_662_000_000 * 0.2) + Math.round(4_662_000_000 * 0.3));
        expect(cash.spent).toBe(2_440_000_000);
        expect(cash.net).toBe(cash.received - cash.spent);
    });
});

describe('portfolio', () => {
    it('rates schedule health', () => {
        expect(scheduleHealth(warehouse, '2026-12-18')).toBe('on-track');
        expect(scheduleHealth({ ...warehouse, physical: 20 }, '2026-12-18')).toBe('behind');
        expect(scheduleHealth(warehouse, '2027-03-01')).toBe('late');
        expect(scheduleHealth(clinic, '2026-12-18')).toBe('done');
    });

    it('recaps pipeline, wins and cash', () => {
        const r = recap(seedProjects());

        expect(r.byTender).toEqual({ prospect: 1, bidding: 1, won: 3, lost: 1 });
        expect(r.winRate).toBe(0.75);
        expect(r.pipelineValue).toBe(5_400_000_000 + 780_000_000);
        expect(r.receivable).toBeGreaterThan(0);
    });
});

describe('register', () => {
    const TODAY = '2026-12-18';
    const register = generateProjects(TODAY);

    it('generates a varied, deterministic register', () => {
        expect(register).toHaveLength(150);
        expect(generateProjects(TODAY)).toEqual(register);
        expect(new Set(register.map((p) => p.id)).size).toBe(150);
        expect(new Set(register.map((p) => p.tender))).toEqual(new Set(['prospect', 'bidding', 'won', 'lost']));
        expect(new Set(register.map((p) => p.stage)).size).toBe(8);
        expect(register.some((p) => paymentStatus(p) === 'paid')).toBe(true);
        expect(register.some((p) => dueStatus(p, TODAY).kind === 'late')).toBe(true);
        expect(register.every((p) => p.startDate <= p.deadline && p.contractValue > 0)).toBe(true);
        expect(register.every((p) => p.tender === 'won' || p.physical === 0)).toBe(true);
        // Clients are visibly invented (Contoh, Fiktif, Sampel, Imajiner) or anonymous.
        expect(register.every((p) => /Contoh|Fiktif|Sampel|Imajiner|^Private owner$/.test(p.client))).toBe(true);
        expect(seedPortfolio(TODAY)).toHaveLength(156);
    });

    it('derives due, payment and stage from the project', () => {
        const [warehouse] = seedProjects();

        expect(durationDays(warehouse)).toBe(211);
        expect(dueStatus(warehouse, '2027-03-02')).toEqual({ kind: 'late', days: 2 });
        expect(dueStatus(warehouse, '2027-02-26')).toEqual({ kind: 'due', days: 2 });
        expect(dueStatus({ ...warehouse, stage: 5 }, '2027-03-02')).toEqual({ kind: 'done' });
        expect(dueLabel(dueStatus(warehouse, '2027-03-02'))).toBe('late 2d');
        expect(dueLabel({ kind: 'due', days: 0 })).toBe('due today');
        expect(dueLabel({ kind: 'done' })).toBe('done');
        expect(paymentStatus(warehouse)).toBe('outstanding');
        expect(paymentStatus({ ...warehouse, terms: warehouse.terms.map((t) => ({ ...t, paid: true })) })).toBe('paid');
        expect(paymentStatus({ ...warehouse, tender: 'bidding' })).toBeNull();
        expect(stageForProgress({ ...warehouse, physical: 100 })).toBe(5);
        expect(stageForProgress({ ...warehouse, physical: 0, stage: 4 })).toBe(3);
        expect(stageForProgress({ ...warehouse, tender: 'bidding', stage: 4 })).toBe(2);
    });
});
