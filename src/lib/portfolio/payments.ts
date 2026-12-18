import { percentOf } from '#lib/portfolio/money.ts';
import { mulberry32, pick, randomInt, sequenceId } from '#lib/portfolio/random.ts';

/**
 * Merchant aggregator / payment gateway demo: merchants, per-method fees
 * (MDR), a transaction status machine, D+1 settlement batches and a
 * QR checkout. Every transaction is fake and generated from a seed.
 */

export type Method = 'qris' | 'va' | 'ewallet' | 'card';
export type TxStatus = 'pending' | 'paid' | 'expired' | 'failed' | 'refunded';
export type TxEvent = 'pay' | 'expire' | 'fail' | 'refund';

export interface Merchant {
    id: string;
    name: string;
    category: string;
    city: string;
}

export interface Transaction {
    id: string;
    ref: string;
    merchantId: string;
    method: Method;
    amount: number;
    fee: number;
    status: TxStatus;
    createdAt: string;
    expiresAt: string;
    paidAt?: string;
}

export const METHOD_LABELS: Record<Method, string> = { qris: 'QRIS', va: 'Virtual account', ewallet: 'E-wallet', card: 'Card' };

/** Checkout window per method, minutes. */
export const EXPIRY_MINUTES: Record<Method, number> = { qris: 15, va: 24 * 60, ewallet: 15, card: 30 };

/** Fee the merchant pays per successful transaction. */
export function feeFor(method: Method, amount: number): number {
    switch (method) {
        case 'qris':
            return percentOf(amount, 0.7);
        case 'va':
            return 4_000;
        case 'ewallet':
            return percentOf(amount, 1.5);
        case 'card':
            return percentOf(amount, 2.9) + 2_000;
    }
}

const TRANSITIONS: Record<TxStatus, Partial<Record<TxEvent, TxStatus>>> = {
    pending: { pay: 'paid', expire: 'expired', fail: 'failed' },
    paid: { refund: 'refunded' },
    expired: {},
    failed: {},
    refunded: {},
};

export function canTransition(status: TxStatus, event: TxEvent): boolean {
    return TRANSITIONS[status][event] !== undefined;
}

export function transition(tx: Transaction, event: TxEvent, at: string): Transaction {
    const next = TRANSITIONS[tx.status][event];

    if (!next) {
        throw new Error(`Cannot ${event} a ${tx.status} transaction`);
    }

    return { ...tx, status: next, paidAt: event === 'pay' ? at : tx.paidAt };
}

/** Net to merchant: only paid transactions earn, refunds give the money back but the fee is kept. */
export function netAmount(tx: Transaction): number {
    if (tx.status === 'paid') {
        return tx.amount - tx.fee;
    }

    return tx.status === 'refunded' ? -tx.fee : 0;
}

export function createTransaction(merchantId: string, method: Method, amount: number, now: Date, seq: number): Transaction {
    if (!Number.isInteger(amount) || amount < 1_000) {
        throw new Error('Minimum amount is Rp 1.000');
    }

    return {
        id: crypto.randomUUID(),
        ref: sequenceId('PG', seq, 6),
        merchantId,
        method,
        amount,
        fee: feeFor(method, amount),
        status: 'pending',
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + EXPIRY_MINUTES[method] * 60_000).toISOString(),
    };
}

export function secondsLeft(tx: Pick<Transaction, 'expiresAt'>, now: Date): number {
    return Math.max(0, Math.floor((new Date(tx.expiresAt).getTime() - now.getTime()) / 1000));
}

/**
 * Text encoded in the demo QR. Deliberately NOT an EMVCo/QRIS payload
 * (those start with "000201"), so no banking app can pay it.
 */
export function demoQrPayload(tx: Pick<Transaction, 'ref' | 'amount'>): string {
    return `DEMO-ONLY NOT-A-PAYMENT ref=${tx.ref} amount=${tx.amount} https://vmasdani.my.id/portfolio/payments`;
}

export interface TxFilter {
    status?: TxStatus | 'all';
    method?: Method | 'all';
    merchantId?: string | 'all';
    query?: string;
}

export function filterTransactions(list: Transaction[], filter: TxFilter): Transaction[] {
    const q = filter.query?.trim().toLowerCase() ?? '';

    return list.filter(
        (tx) =>
            (!filter.status || filter.status === 'all' || tx.status === filter.status) &&
            (!filter.method || filter.method === 'all' || tx.method === filter.method) &&
            (!filter.merchantId || filter.merchantId === 'all' || tx.merchantId === filter.merchantId) &&
            (q === '' || tx.ref.toLowerCase().includes(q) || String(tx.amount).includes(q)),
    );
}

export interface Summary {
    count: number;
    paidCount: number;
    gross: number;
    fees: number;
    net: number;
    /** Paid / (paid + expired + failed + refunded), 0..1; pending excluded. */
    successRate: number;
    byMethod: Record<Method, number>;
}

export function summarize(list: Transaction[]): Summary {
    const paid = list.filter((tx) => tx.status === 'paid' || tx.status === 'refunded');
    const settled = paid.filter((tx) => tx.status === 'paid');
    const decided = list.filter((tx) => tx.status !== 'pending').length;
    const byMethod: Record<Method, number> = { qris: 0, va: 0, ewallet: 0, card: 0 };

    for (const tx of settled) {
        byMethod[tx.method] += tx.amount;
    }

    return {
        count: list.length,
        paidCount: settled.length,
        gross: settled.reduce((n, tx) => n + tx.amount, 0),
        fees: paid.reduce((n, tx) => n + tx.fee, 0),
        net: list.reduce((n, tx) => n + netAmount(tx), 0),
        successRate: decided === 0 ? 0 : settled.length / decided,
        byMethod,
    };
}

export interface SettlementBatch {
    merchantId: string;
    /** Settlement date, YYYY-MM-DD (D+1 from payment, UTC). */
    date: string;
    count: number;
    gross: number;
    fees: number;
    net: number;
    status: 'settled' | 'scheduled';
}

function addDays(iso: string, days: number): string {
    const d = new Date(iso);
    d.setUTCDate(d.getUTCDate() + days);

    return d.toISOString().slice(0, 10);
}

/** Paid transactions grouped per merchant into D+1 batches. */
export function settlementBatches(list: Transaction[], now: Date): SettlementBatch[] {
    const today = now.toISOString().slice(0, 10);
    const batches = new Map<string, SettlementBatch>();

    for (const tx of list) {
        if (tx.status !== 'paid' || !tx.paidAt) {
            continue;
        }

        const date = addDays(tx.paidAt, 1);
        const key = `${tx.merchantId}|${date}`;
        const batch = batches.get(key) ?? {
            merchantId: tx.merchantId,
            date,
            count: 0,
            gross: 0,
            fees: 0,
            net: 0,
            status: date <= today ? 'settled' : 'scheduled',
        };

        batch.count += 1;
        batch.gross += tx.amount;
        batch.fees += tx.fee;
        batch.net += tx.amount - tx.fee;
        batches.set(key, batch);
    }

    return [...batches.values()].sort((a, b) => b.date.localeCompare(a.date) || a.merchantId.localeCompare(b.merchantId));
}

export const demoMerchants: Merchant[] = [
    { id: 'm-kopi', name: 'Kedai Kopi Contoh', category: 'Food & beverage', city: 'Jakarta' },
    { id: 'm-laundry', name: 'Laundry Kilat Demo', category: 'Services', city: 'Bekasi' },
    { id: 'm-bangunan', name: 'Toko Bangunan Sampel', category: 'Retail', city: 'Bogor' },
    { id: 'm-apotek', name: 'Apotek Fiktif Sehat', category: 'Health', city: 'Depok' },
    { id: 'm-kursus', name: 'Kursus Coding Imajiner', category: 'Education', city: 'Bandung' },
];

/** Deterministic fake history: `count` transactions spread over the last `days` days before `now`. */
export function seedTransactions(now: Date, count = 120, days = 7, seed = 2026): Transaction[] {
    const rng = mulberry32(seed);
    const methods: Method[] = ['qris', 'qris', 'qris', 'va', 'ewallet', 'ewallet', 'card'];
    const list: Transaction[] = [];

    for (let i = 0; i < count; i++) {
        const merchant = pick(rng, demoMerchants);
        const method = pick(rng, methods);
        const amount = randomInt(rng, 2, method === 'va' ? 400 : 120) * 2_500;
        const created = new Date(now.getTime() - rng() * days * 86_400_000);
        let tx = createTransaction(merchant.id, method, amount, created, i + 1);
        const roll = rng();
        const paidAt = new Date(created.getTime() + randomInt(rng, 20, 600) * 1000).toISOString();

        if (new Date(tx.expiresAt) > now && roll > 0.9) {
            // still pending
        } else if (roll < 0.8) {
            tx = transition(tx, 'pay', paidAt);

            if (rng() < 0.03) {
                tx = transition(tx, 'refund', paidAt);
            }
        } else if (roll < 0.93) {
            tx = transition(tx, 'expire', tx.expiresAt);
        } else {
            tx = transition(tx, 'fail', paidAt);
        }

        list.push({ ...tx, id: `seed-${i + 1}` });
    }

    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
