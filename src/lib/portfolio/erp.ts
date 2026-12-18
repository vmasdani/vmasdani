import { sequenceId } from '#lib/portfolio/random.ts';

/**
 * Supply chain of the EPC ERP demo: items, multi-level bills of materials, purchase orders with an
 * amount-based approval chain, a signed stock ledger and work orders.
 * Every function is pure and returns new state, so the page just reassigns.
 */

export type ItemKind = 'raw' | 'sub' | 'finished';

export interface Item {
    sku: string;
    name: string;
    unit: string;
    kind: ItemKind;
    /** Standard cost per unit, whole rupiah. */
    cost: number;
    reorderPoint: number;
}

export interface BomLine {
    sku: string;
    qty: number;
}

/** product SKU -> components per one unit of product. */
export type Boms = Record<string, BomLine[]>;

export type ApprovalRole = 'Supervisor' | 'Finance' | 'Director';
export type PoStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'received';

export interface PoLine {
    sku: string;
    qty: number;
    price: number;
}

export interface Approval {
    role: ApprovalRole;
    decision: 'approved' | 'rejected';
    at: string;
    note?: string;
}

export interface PurchaseOrder {
    id: string;
    supplier: string;
    lines: PoLine[];
    status: PoStatus;
    approvals: Approval[];
    createdAt: string;
}

export type MoveReason = 'opening' | 'receive' | 'consume' | 'produce' | 'adjust';

export interface StockMove {
    id: string;
    sku: string;
    /** Signed: positive into stock, negative out. */
    qty: number;
    reason: MoveReason;
    ref: string;
    at: string;
}

export interface WorkOrder {
    id: string;
    product: string;
    qty: number;
    at: string;
}

export interface ErpState {
    items: Item[];
    boms: Boms;
    orders: PurchaseOrder[];
    moves: StockMove[];
    workOrders: WorkOrder[];
    seq: number;
}

/** Approval thresholds (inclusive upper bounds) on the PO total. */
export const APPROVAL_LIMITS: { role: ApprovalRole; above: number }[] = [
    { role: 'Supervisor', above: 0 },
    { role: 'Finance', above: 5_000_000 },
    { role: 'Director', above: 25_000_000 },
];

export function poTotal(po: Pick<PurchaseOrder, 'lines'>): number {
    return po.lines.reduce((sum, line) => sum + line.qty * line.price, 0);
}

/** Roles that must approve, in order: bigger orders climb further up the chain. */
export function requiredApprovals(total: number): ApprovalRole[] {
    return APPROVAL_LIMITS.filter((limit) => total > limit.above || limit.above === 0).map((limit) => limit.role);
}

/** The role whose decision is pending, or null when none is (not submitted, done or rejected). */
export function nextApprover(po: PurchaseOrder): ApprovalRole | null {
    if (po.status !== 'submitted') {
        return null;
    }

    const done = new Set(po.approvals.filter((a) => a.decision === 'approved').map((a) => a.role));

    return requiredApprovals(poTotal(po)).find((role) => !done.has(role)) ?? null;
}

function replaceOrder(state: ErpState, po: PurchaseOrder): ErpState {
    return { ...state, orders: state.orders.map((order) => (order.id === po.id ? po : order)) };
}

function findOrder(state: ErpState, id: string): PurchaseOrder {
    const po = state.orders.find((order) => order.id === id);

    if (!po) {
        throw new Error(`Unknown purchase order ${id}`);
    }

    return po;
}

export function createPo(state: ErpState, supplier: string, lines: PoLine[], at: string): ErpState {
    const clean = lines.filter((line) => line.qty > 0);

    if (supplier.trim() === '' || clean.length === 0) {
        throw new Error('A purchase order needs a supplier and at least one line');
    }

    const seq = state.seq + 1;
    const po: PurchaseOrder = { id: sequenceId('PO', seq), supplier: supplier.trim(), lines: clean, status: 'draft', approvals: [], createdAt: at };

    return { ...state, seq, orders: [po, ...state.orders] };
}

export function submitPo(state: ErpState, id: string): ErpState {
    const po = findOrder(state, id);

    if (po.status !== 'draft') {
        throw new Error(`${id} is ${po.status}, only drafts can be submitted`);
    }

    return replaceOrder(state, { ...po, status: 'submitted' });
}

/** Record the pending approver's decision; the last approval moves the PO to approved. */
export function decidePo(state: ErpState, id: string, decision: Approval['decision'], at: string, note?: string): ErpState {
    const po = findOrder(state, id);
    const role = nextApprover(po);

    if (!role) {
        throw new Error(`${id} is not waiting for approval`);
    }

    const approvals = [...po.approvals, { role, decision, at, note }];
    let status: PoStatus = po.status;

    if (decision === 'rejected') {
        status = 'rejected';
    } else if (nextApprover({ ...po, approvals }) === null) {
        status = 'approved';
    }

    return replaceOrder(state, { ...po, approvals, status });
}

/** Goods receipt: approved PO -> received, one positive stock move per line. */
export function receivePo(state: ErpState, id: string, at: string): ErpState {
    const po = findOrder(state, id);

    if (po.status !== 'approved') {
        throw new Error(`${id} must be approved before receiving`);
    }

    let seq = state.seq;
    const moves = po.lines.map(
        (line): StockMove => ({ id: sequenceId('MV', ++seq, 5), sku: line.sku, qty: line.qty, reason: 'receive', ref: po.id, at }),
    );

    return { ...replaceOrder(state, { ...po, status: 'received' }), seq, moves: [...moves, ...state.moves] };
}

export function stockLevels(moves: StockMove[]): Record<string, number> {
    const levels: Record<string, number> = {};

    for (const move of moves) {
        levels[move.sku] = (levels[move.sku] ?? 0) + move.qty;
    }

    return levels;
}

/**
 * Direct components needed for `qty` of `product` (one BOM level). Use
 * explodeBom for the full tree down to raw materials.
 */
export function directNeeds(boms: Boms, product: string, qty: number): Record<string, number> {
    const needs: Record<string, number> = {};

    for (const line of boms[product] ?? []) {
        needs[line.sku] = (needs[line.sku] ?? 0) + line.qty * qty;
    }

    return needs;
}

/** Multi-level explosion to leaf (raw) materials. Throws on a BOM cycle. */
export function explodeBom(boms: Boms, product: string, qty: number, path: string[] = []): Record<string, number> {
    if (path.includes(product)) {
        throw new Error(`BOM cycle: ${[...path, product].join(' > ')}`);
    }

    const lines = boms[product];

    if (!lines || lines.length === 0) {
        return { [product]: qty };
    }

    const totals: Record<string, number> = {};

    for (const line of lines) {
        for (const [sku, n] of Object.entries(explodeBom(boms, line.sku, line.qty * qty, [...path, product]))) {
            totals[sku] = (totals[sku] ?? 0) + n;
        }
    }

    return totals;
}

/** Rolled-up standard cost of one unit from its BOM (falls back to the item cost for leaves). */
export function rolledCost(items: Item[], boms: Boms, sku: string): number {
    const raw = explodeBom(boms, sku, 1);

    return Object.entries(raw).reduce((sum, [part, qty]) => sum + qty * (items.find((item) => item.sku === part)?.cost ?? 0), 0);
}

export interface Shortage {
    sku: string;
    need: number;
    have: number;
    short: number;
}

/** Direct components missing to build `qty` of `product` from what is on hand. */
export function shortages(state: ErpState, product: string, qty: number): Shortage[] {
    const levels = stockLevels(state.moves);

    return Object.entries(directNeeds(state.boms, product, qty))
        .map(([sku, need]) => ({ sku, need, have: levels[sku] ?? 0, short: Math.max(0, need - (levels[sku] ?? 0)) }))
        .filter((row) => row.short > 0);
}

/** Work order: consume direct components and add the product to stock. */
export function produce(state: ErpState, product: string, qty: number, at: string): ErpState {
    if (!state.boms[product]?.length) {
        throw new Error(`${product} has no bill of materials`);
    }

    if (!(qty > 0)) {
        throw new Error('Quantity must be positive');
    }

    const missing = shortages(state, product, qty);

    if (missing.length > 0) {
        throw new Error(`Not enough stock: ${missing.map((m) => `${m.sku} short ${m.short}`).join(', ')}`);
    }

    let seq = state.seq + 1;
    const wo: WorkOrder = { id: sequenceId('WO', seq), product, qty, at };
    const consume = Object.entries(directNeeds(state.boms, product, qty)).map(
        ([sku, need]): StockMove => ({ id: sequenceId('MV', ++seq, 5), sku, qty: -need, reason: 'consume', ref: wo.id, at }),
    );
    const output: StockMove = { id: sequenceId('MV', ++seq, 5), sku: product, qty, reason: 'produce', ref: wo.id, at };

    return { ...state, seq, workOrders: [wo, ...state.workOrders], moves: [output, ...consume, ...state.moves] };
}

export function belowReorder(items: Item[], levels: Record<string, number>): Item[] {
    return items.filter((item) => (levels[item.sku] ?? 0) <= item.reorderPoint);
}

export function inventoryValue(items: Item[], levels: Record<string, number>): number {
    return items.reduce((sum, item) => sum + Math.max(0, levels[item.sku] ?? 0) * item.cost, 0);
}

/** Panel-maker supply chain: plate, copper and components become enclosures and busbar sets, then panels. */
export function seedErp(at = '2026-12-01T08:00:00.000Z'): ErpState {
    const items: Item[] = [
        { sku: 'RM-PLATE', name: 'Steel plate 2 mm (1,2 x 2,4 m)', unit: 'sheet', kind: 'raw', cost: 650_000, reorderPoint: 20 },
        { sku: 'RM-CU', name: 'Copper busbar 10 x 100 (4 m)', unit: 'bar', kind: 'raw', cost: 4_200_000, reorderPoint: 6 },
        { sku: 'RM-MCCB', name: 'MCCB 3P 250A', unit: 'pcs', kind: 'raw', cost: 3_800_000, reorderPoint: 8 },
        { sku: 'RM-CABLE', name: 'Control cable NYAF 2,5 mm² (100 m)', unit: 'roll', kind: 'raw', cost: 900_000, reorderPoint: 10 },
        { sku: 'RM-PAINT', name: 'Powder coat RAL 7035 (kg)', unit: 'kg', kind: 'raw', cost: 95_000, reorderPoint: 25 },
        { sku: 'SA-ENCL', name: 'Enclosure 2000 x 800 x 600, coated', unit: 'pcs', kind: 'sub', cost: 0, reorderPoint: 2 },
        { sku: 'SA-BUS', name: 'Busbar set 2500A, fabricated', unit: 'set', kind: 'sub', cost: 0, reorderPoint: 2 },
        { sku: 'FG-LVMDP', name: 'LVMDP section 2500A', unit: 'pcs', kind: 'finished', cost: 0, reorderPoint: 1 },
    ];
    const boms: Boms = {
        'SA-ENCL': [
            { sku: 'RM-PLATE', qty: 6 },
            { sku: 'RM-PAINT', qty: 8 },
        ],
        'SA-BUS': [{ sku: 'RM-CU', qty: 3 }],
        'FG-LVMDP': [
            { sku: 'SA-ENCL', qty: 1 },
            { sku: 'SA-BUS', qty: 1 },
            { sku: 'RM-MCCB', qty: 4 },
            { sku: 'RM-CABLE', qty: 2 },
        ],
    };
    const opening: [string, number][] = [
        ['RM-PLATE', 26],
        ['RM-CU', 5],
        ['RM-MCCB', 12],
        ['RM-CABLE', 14],
        ['RM-PAINT', 40],
        ['SA-ENCL', 1],
        ['FG-LVMDP', 1],
    ];
    const moves = opening.map(
        ([sku, qty], i): StockMove => ({ id: sequenceId('MV', i + 1, 5), sku, qty, reason: 'opening', ref: 'Opening balance', at }),
    );

    let state: ErpState = { items, boms, orders: [], moves, workOrders: [], seq: moves.length };
    state = createPo(state, 'CV Baja Contoh', [{ sku: 'RM-PLATE', qty: 30, price: 640_000 }], at);
    state = createPo(state, 'PT Tembaga Fiktif', [{ sku: 'RM-CU', qty: 8, price: 4_150_000 }], at);
    state = submitPo(state, state.orders[0].id);

    return state;
}
