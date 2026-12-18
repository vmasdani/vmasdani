import { checkout, demoProducts, seedHistory, type CartLine, type Discount, type Sale, type Shift, type Tender } from '#lib/portfolio/pos.ts';

export interface PosData {
    shift: Shift | null;
    closedShifts: Shift[];
    sales: Sale[];
    seq: number;
    cart: CartLine[];
}

export const STORE = { name: 'KEDAI DEMO', address: 'Jl. Contoh No. 1, Jakarta' };

const empty = (): PosData => {
    const history = seedHistory(new Date());

    return { shift: null, closedShifts: history.shifts, sales: history.sales, seq: history.seq, cart: [] };
};

/** POS state shared by the register, shift and sales pages; persisted by the layout. */
class PosStore {
    data = $state<PosData>(empty());
    receipt = $state<Sale | null>(null);
    error = $state<string | null>(null);

    pay(discount: Discount | null, tender: Tender, paid: number): boolean {
        if (!this.data.shift) {
            this.error = 'Open a shift first.';

            return false;
        }

        try {
            const sale = checkout({
                cart: this.data.cart,
                products: demoProducts,
                discount,
                tender,
                paid,
                shift: this.data.shift,
                seq: this.data.seq + 1,
                at: new Date().toISOString(),
            });
            this.data.sales = [sale, ...this.data.sales];
            this.data.seq += 1;
            this.data.cart = [];
            this.error = null;
            this.receipt = sale;

            return true;
        } catch (err) {
            this.error = err instanceof Error ? err.message : String(err);

            return false;
        }
    }

    openShift(openingCash: number): void {
        this.data.shift = { id: crypto.randomUUID(), cashier: 'Demo cashier', openedAt: new Date().toISOString(), openingCash };
    }

    closeShift(countedCash: number): void {
        if (!this.data.shift) {
            return;
        }

        this.data.closedShifts = [{ ...this.data.shift, closedAt: new Date().toISOString(), countedCash }, ...this.data.closedShifts].slice(0, 30);
        this.data.shift = null;
    }

    reset(): void {
        this.data = empty();
        this.receipt = null;
        this.error = null;
    }
}

export const pos = new PosStore();
