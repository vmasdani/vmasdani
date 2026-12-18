import {
    belowReorder,
    createPo,
    decidePo,
    explodeBom,
    nextApprover,
    poTotal,
    produce,
    receivePo,
    requiredApprovals,
    rolledCost,
    seedErp,
    shortages,
    stockLevels,
    submitPo,
} from '#lib/portfolio/erp.ts';
import { describe, expect, it } from 'vitest';

const AT = '2026-12-02T00:00:00.000Z';

describe('erp approvals', () => {
    it('climbs the chain with the order total', () => {
        expect(requiredApprovals(1_000_000)).toEqual(['Supervisor']);
        expect(requiredApprovals(5_000_000)).toEqual(['Supervisor']);
        expect(requiredApprovals(5_000_001)).toEqual(['Supervisor', 'Finance']);
        expect(requiredApprovals(30_000_000)).toEqual(['Supervisor', 'Finance', 'Director']);
    });

    it('walks a PO from draft to received and books stock', () => {
        let state = createPo(seedErp(), 'Supplier', [{ sku: 'RM-BOLT', qty: 1000, price: 6_000 }], AT);
        const id = state.orders[0].id;

        expect(poTotal(state.orders[0])).toBe(6_000_000);
        expect(() => decidePo(state, id, 'approved', AT)).toThrow(/not waiting/);

        state = submitPo(state, id);
        expect(nextApprover(state.orders[0])).toBe('Supervisor');
        state = decidePo(state, id, 'approved', AT);
        expect(state.orders[0].status).toBe('submitted');
        expect(nextApprover(state.orders[0])).toBe('Finance');
        state = decidePo(state, id, 'approved', AT);
        expect(state.orders[0].status).toBe('approved');

        const before = stockLevels(state.moves)['RM-BOLT'];
        state = receivePo(state, id, AT);
        expect(state.orders[0].status).toBe('received');
        expect(stockLevels(state.moves)['RM-BOLT']).toBe(before + 1000);
        expect(() => receivePo(state, id, AT)).toThrow();
    });

    it('stops at a rejection', () => {
        let state = createPo(seedErp(), 'Supplier', [{ sku: 'RM-BOLT', qty: 10, price: 1_000 }], AT);
        const id = state.orders[0].id;
        state = decidePo(submitPo(state, id), id, 'rejected', AT, 'Too expensive');

        expect(state.orders[0].status).toBe('rejected');
        expect(nextApprover(state.orders[0])).toBeNull();
    });

    it('rejects empty orders', () => {
        expect(() => createPo(seedErp(), '', [{ sku: 'RM-BOLT', qty: 1, price: 1 }], AT)).toThrow();
        expect(() => createPo(seedErp(), 'X', [{ sku: 'RM-BOLT', qty: 0, price: 1 }], AT)).toThrow();
    });
});

describe('erp bom and production', () => {
    it('explodes multi-level BOMs to raw materials', () => {
        const { boms } = seedErp();

        expect(explodeBom(boms, 'FG-DESK', 2)).toEqual({ 'RM-STEEL': 4, 'RM-BOLT': 40, 'RM-PAINT': 2, 'RM-PLY': 1, 'RM-EDGE': 8 });
        expect(() => explodeBom({ A: [{ sku: 'B', qty: 1 }], B: [{ sku: 'A', qty: 1 }] }, 'A', 1)).toThrow(/cycle/);
    });

    it('rolls up standard cost', () => {
        const { items, boms } = seedErp();

        // frame 2*185k + 12*2.5k + 95k = 495k; top 160k + 24k = 184k; bolts 8*2.5k = 20k
        expect(rolledCost(items, boms, 'FG-DESK')).toBe(699_000);
    });

    it('produces only with enough components and books the ledger', () => {
        let state = seedErp();

        expect(shortages(state, 'FG-DESK', 1).map((s) => s.sku)).toEqual(['SA-TOP']);
        expect(() => produce(state, 'FG-DESK', 1, AT)).toThrow(/SA-TOP/);

        state = produce(state, 'SA-TOP', 2, AT);
        state = produce(state, 'FG-DESK', 1, AT);
        const levels = stockLevels(state.moves);

        expect(levels['FG-DESK']).toBe(3);
        expect(levels['SA-TOP']).toBe(1);
        expect(levels['SA-FRAME']).toBe(0);
        expect(levels['RM-PLY']).toBe(4);
        expect(state.workOrders).toHaveLength(2);
    });

    it('flags items at or below their reorder point', () => {
        const state = seedErp();

        expect(belowReorder(state.items, stockLevels(state.moves)).map((i) => i.sku)).toContain('RM-PLY');
    });
});
