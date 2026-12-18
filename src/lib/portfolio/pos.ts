import { formatRupiah, groupDigits, percentOf } from '#lib/portfolio/money.ts';
import { mulberry32, pick, randomInt, sequenceId } from '#lib/portfolio/random.ts';

/**
 * Practical point of sale: cart, discount, PPN, cash change with quick
 * tenders, shifts with cash reconciliation and a 32-column (58 mm) receipt.
 * All amounts are whole rupiah.
 */

export interface Product {
    id: string;
    name: string;
    price: number;
    category: string;
    emoji: string;
}

export interface CartLine {
    productId: string;
    qty: number;
}

export interface Discount {
    type: 'percent' | 'amount';
    value: number;
}

export interface Totals {
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
    items: number;
}

export type Tender = 'cash' | 'qr';

export interface SaleLine {
    name: string;
    price: number;
    qty: number;
}

export interface Sale {
    id: string;
    number: string;
    at: string;
    lines: SaleLine[];
    totals: Totals;
    tender: Tender;
    paid: number;
    change: number;
    shiftId: string;
}

export interface Shift {
    id: string;
    cashier: string;
    openedAt: string;
    openingCash: number;
    closedAt?: string;
    countedCash?: number;
}

export const PPN_PERCENT = 11;

export function addToCart(cart: CartLine[], productId: string, qty = 1): CartLine[] {
    const existing = cart.find((line) => line.productId === productId);

    if (existing) {
        return setQty(cart, productId, existing.qty + qty);
    }

    return qty > 0 ? [...cart, { productId, qty }] : cart;
}

/** Set a line's quantity; zero or less removes it. */
export function setQty(cart: CartLine[], productId: string, qty: number): CartLine[] {
    if (qty <= 0) {
        return cart.filter((line) => line.productId !== productId);
    }

    return cart.map((line) => (line.productId === productId ? { ...line, qty: Math.floor(qty) } : line));
}

export function cartLines(cart: CartLine[], products: Product[]): SaleLine[] {
    return cart.flatMap((line) => {
        const product = products.find((p) => p.id === line.productId);

        return product ? [{ name: product.name, price: product.price, qty: line.qty }] : [];
    });
}

/** Subtotal, then discount (capped at subtotal), then PPN on the discounted amount. */
export function computeTotals(lines: SaleLine[], discount: Discount | null = null, taxPercent = PPN_PERCENT): Totals {
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    let off = 0;

    if (discount && discount.value > 0) {
        off = discount.type === 'percent' ? percentOf(subtotal, Math.min(100, discount.value)) : Math.round(discount.value);
    }

    off = Math.min(off, subtotal);
    const tax = percentOf(subtotal - off, taxPercent);

    return { subtotal, discount: off, tax, total: subtotal - off + tax, items: lines.reduce((n, line) => n + line.qty, 0) };
}

export function changeDue(total: number, paid: number): number {
    if (paid < total) {
        throw new Error(`Paid ${formatRupiah(paid)} is short of ${formatRupiah(total)}`);
    }

    return paid - total;
}

const NOTES = [2_000, 5_000, 10_000, 20_000, 50_000, 100_000];

/**
 * Quick-tender buttons a cashier actually uses: exact amount, the next round
 * thousand and the banknotes or note combos just above the total.
 */
export function quickTenders(total: number): number[] {
    if (total <= 0) {
        return [];
    }

    const candidates = new Set<number>([total, Math.ceil(total / 1_000) * 1_000, Math.ceil(total / 10_000) * 10_000]);

    for (const note of NOTES) {
        candidates.add(Math.ceil(total / note) * note);
    }

    return [...candidates]
        .filter((n) => n >= total)
        .sort((a, b) => a - b)
        .slice(0, 5);
}

export function checkout({
    cart,
    products,
    discount,
    tender,
    paid,
    shift,
    seq,
    at,
}: {
    cart: CartLine[];
    products: Product[];
    discount: Discount | null;
    tender: Tender;
    paid: number;
    shift: Shift;
    seq: number;
    at: string;
}): Sale {
    if (shift.closedAt) {
        throw new Error('Open a shift before selling');
    }

    const lines = cartLines(cart, products);

    if (lines.length === 0) {
        throw new Error('The cart is empty');
    }

    const totals = computeTotals(lines, discount);
    const amount = tender === 'qr' ? totals.total : paid;

    return {
        id: crypto.randomUUID(),
        number: sequenceId('TRX', seq, 5),
        at,
        lines,
        totals,
        tender,
        paid: amount,
        change: changeDue(totals.total, amount),
        shiftId: shift.id,
    };
}

export interface ShiftSummary {
    count: number;
    gross: number;
    discounts: number;
    tax: number;
    cashSales: number;
    qrSales: number;
    expectedCash: number;
    variance: number | null;
}

export function shiftSummary(shift: Shift, sales: Sale[]): ShiftSummary {
    const own = sales.filter((sale) => sale.shiftId === shift.id);
    const sum = (pick: (sale: Sale) => number) => own.reduce((n, sale) => n + pick(sale), 0);
    const cashSales = sum((s) => (s.tender === 'cash' ? s.totals.total : 0));
    const expectedCash = shift.openingCash + cashSales;

    return {
        count: own.length,
        gross: sum((s) => s.totals.total),
        discounts: sum((s) => s.totals.discount),
        tax: sum((s) => s.totals.tax),
        cashSales,
        qrSales: sum((s) => (s.tender === 'qr' ? s.totals.total : 0)),
        expectedCash,
        variance: shift.countedCash === undefined ? null : shift.countedCash - expectedCash,
    };
}

const WIDTH = 32;

function row(left: string, right: string): string {
    const space = WIDTH - right.length;
    const l = left.length > space - 1 ? `${left.slice(0, space - 2)}…` : left;

    return l + ' '.repeat(Math.max(1, space - l.length)) + right;
}

function center(text: string): string {
    const pad = Math.max(0, Math.floor((WIDTH - text.length) / 2));

    return ' '.repeat(pad) + text;
}

/** Plain-text receipt for a 58 mm thermal printer (32 characters per line). */
export function receiptText(sale: Sale, store: { name: string; address: string }): string {
    const rule = '-'.repeat(WIDTH);
    const date = sale.at.slice(0, 16).replace('T', ' ');
    const lines = [center(store.name), center(store.address), rule, row(sale.number, date), rule];

    for (const line of sale.lines) {
        lines.push(line.name.slice(0, WIDTH));
        lines.push(row(`  ${line.qty} x ${groupDigits(line.price)}`, groupDigits(line.qty * line.price)));
    }

    lines.push(rule, row('Subtotal', groupDigits(sale.totals.subtotal)));

    if (sale.totals.discount > 0) {
        lines.push(row('Discount', `-${groupDigits(sale.totals.discount)}`));
    }

    lines.push(
        row(`PPN ${PPN_PERCENT}%`, groupDigits(sale.totals.tax)),
        row('TOTAL', groupDigits(sale.totals.total)),
        row(sale.tender === 'cash' ? 'Cash' : 'QR', groupDigits(sale.paid)),
        row('Change', groupDigits(sale.change)),
        rule,
        center('Thank you!'),
        center('DEMO RECEIPT - NOT A TAX INVOICE'),
    );

    return lines.join('\n');
}

export const demoProducts: Product[] = [
    { id: 'kopi-susu', name: 'Es Kopi Susu', price: 18_000, category: 'Drinks', emoji: '🧋' },
    { id: 'americano', name: 'Americano', price: 15_000, category: 'Drinks', emoji: '☕' },
    { id: 'teh-tarik', name: 'Teh Tarik', price: 12_000, category: 'Drinks', emoji: '🍵' },
    { id: 'jeruk', name: 'Es Jeruk', price: 10_000, category: 'Drinks', emoji: '🍊' },
    { id: 'nasgor', name: 'Nasi Goreng Spesial', price: 28_000, category: 'Food', emoji: '🍛' },
    { id: 'mie', name: 'Mie Ayam', price: 22_000, category: 'Food', emoji: '🍜' },
    { id: 'sate', name: 'Sate Ayam (10)', price: 30_000, category: 'Food', emoji: '🍢' },
    { id: 'roti', name: 'Roti Bakar Coklat', price: 16_000, category: 'Snacks', emoji: '🍞' },
    { id: 'pisang', name: 'Pisang Goreng', price: 12_000, category: 'Snacks', emoji: '🍌' },
    { id: 'kentang', name: 'Kentang Goreng', price: 15_000, category: 'Snacks', emoji: '🍟' },
    { id: 'air', name: 'Air Mineral', price: 5_000, category: 'Drinks', emoji: '💧' },
    { id: 'donat', name: 'Donat Gula', price: 8_000, category: 'Snacks', emoji: '🍩' },
];

/**
 * Two weeks of closed shifts and their sales before `now`, so the sales and
 * shift pages have history: busier weekends, a cash/QR mix, the odd
 * discount, and small counting differences at close.
 */
export function seedHistory(now: Date, days = 14, seed = 7): { shifts: Shift[]; sales: Sale[]; seq: number } {
    const rng = mulberry32(seed);
    const shifts: Shift[] = [];
    const sales: Sale[] = [];
    let seq = 0;

    for (let d = days; d >= 1; d--) {
        const open = new Date(now.getTime() - d * 86_400_000);
        open.setUTCHours(1, 0, 0, 0); // 08:00 WIB
        const weekend = open.getUTCDay() === 0 || open.getUTCDay() === 6;
        const shift: Shift = { id: `shift-${d}`, cashier: pick(rng, ['Ani', 'Budi', 'Citra']), openedAt: open.toISOString(), openingCash: 300_000 };
        const minutes = Array.from({ length: randomInt(rng, weekend ? 45 : 25, weekend ? 70 : 45) }, () => randomInt(rng, 5, 715)).sort(
            (a, b) => a - b,
        );

        for (const minute of minutes) {
            let cart: CartLine[] = [];

            for (let n = randomInt(rng, 1, 4); n > 0; n--) {
                cart = addToCart(cart, pick(rng, demoProducts).id, randomInt(rng, 1, 2));
            }

            const lines = cartLines(cart, demoProducts);
            const discount: Discount | null = rng() < 0.08 ? { type: 'percent', value: 10 } : null;
            const tender: Tender = rng() < 0.45 ? 'qr' : 'cash';
            const total = computeTotals(lines, discount).total;
            seq += 1;
            const sale = checkout({
                cart,
                products: demoProducts,
                discount,
                tender,
                paid: pick(rng, quickTenders(total)),
                shift,
                seq,
                at: new Date(open.getTime() + minute * 60_000).toISOString(),
            });
            sales.push({ ...sale, id: `sale-${seq}` });
        }

        const expected = shiftSummary(shift, sales).expectedCash;
        const variance = rng() < 0.7 ? 0 : pick(rng, [-5_000, -2_000, -1_000, 1_000, 2_000]);
        shifts.push({ ...shift, closedAt: new Date(open.getTime() + 12 * 3_600_000).toISOString(), countedCash: expected + variance });
    }

    return { shifts: shifts.reverse(), sales: sales.reverse(), seq };
}
