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
        let state = createPo(seedErp(), 'Supplier', [{ sku: 'RM-CABLE', qty: 6, price: 1_000_000 }], AT);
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

        const before = stockLevels(state.moves)['RM-CABLE'];
        state = receivePo(state, id, AT);
        expect(state.orders[0].status).toBe('received');
        expect(stockLevels(state.moves)['RM-CABLE']).toBe(before + 6);
        expect(() => receivePo(state, id, AT)).toThrow();
    });

    it('stops at a rejection', () => {
        let state = createPo(seedErp(), 'Supplier', [{ sku: 'RM-PAINT', qty: 10, price: 1_000 }], AT);
        const id = state.orders[0].id;
        state = decidePo(submitPo(state, id), id, 'rejected', AT, 'Too expensive');

        expect(state.orders[0].status).toBe('rejected');
        expect(nextApprover(state.orders[0])).toBeNull();
    });

    it('rejects empty orders', () => {
        expect(() => createPo(seedErp(), '', [{ sku: 'RM-PAINT', qty: 1, price: 1 }], AT)).toThrow();
        expect(() => createPo(seedErp(), 'X', [{ sku: 'RM-PAINT', qty: 0, price: 1 }], AT)).toThrow();
    });
});

describe('erp bom and production', () => {
    it('explodes multi-level BOMs to raw materials', () => {
        const { boms } = seedErp();

        expect(explodeBom(boms, 'FG-LVMDP', 2)).toEqual({ 'RM-PLATE': 12, 'RM-PAINT': 16, 'RM-CU': 6, 'RM-MCCB': 8, 'RM-CABLE': 4 });
        expect(() => explodeBom({ A: [{ sku: 'B', qty: 1 }], B: [{ sku: 'A', qty: 1 }] }, 'A', 1)).toThrow(/cycle/);
    });

    it('rolls up standard cost', () => {
        const { items, boms } = seedErp();

        // enclosure 6*650k + 8*95k; busbar 3*4.2M; 4 MCCB * 3.8M; 2 cable rolls * 900k
        expect(rolledCost(items, boms, 'FG-LVMDP')).toBe(34_260_000);
    });

    it('produces only with enough components and books the ledger', () => {
        let state = seedErp();

        expect(shortages(state, 'FG-LVMDP', 1).map((s) => s.sku)).toEqual(['SA-BUS']);
        expect(() => produce(state, 'FG-LVMDP', 1, AT)).toThrow(/SA-BUS/);
        expect(() => produce(state, 'SA-BUS', 2, AT)).toThrow(/RM-CU/);

        state = produce(state, 'SA-BUS', 1, AT);
        state = produce(state, 'FG-LVMDP', 1, AT);
        const levels = stockLevels(state.moves);

        expect(levels['FG-LVMDP']).toBe(2);
        expect(levels['SA-BUS']).toBe(0);
        expect(levels['SA-ENCL']).toBe(0);
        expect(levels['RM-CU']).toBe(2);
        expect(levels['RM-MCCB']).toBe(8);
        expect(state.workOrders).toHaveLength(2);
    });

    it('flags items at or below their reorder point', () => {
        const state = seedErp();

        expect(belowReorder(state.items, stockLevels(state.moves)).map((i) => i.sku)).toContain('RM-CU');
    });
});
