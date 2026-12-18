import {
    canTransition,
    createTransaction,
    seedTransactions,
    transition,
    type Method,
    type Transaction,
    type TxEvent,
} from '#lib/portfolio/payments.ts';

export interface PgData {
    transactions: Transaction[];
    seq: number;
}

const fresh = (): PgData => {
    const transactions = seedTransactions(new Date(), 600);

    return { transactions, seq: transactions.length };
};

/** Payment gateway state shared by the demo's pages; persisted by its layout. */
class PaymentsStore {
    data = $state<PgData>(fresh());
    now = $state(new Date());
    callbacks = $state<string[]>([]);
    checkoutId = $state<string | null>(null);

    /** Move a transaction through the status machine and log the merchant callback it would trigger. */
    apply(id: string, event: TxEvent): void {
        const at = new Date().toISOString();

        this.data.transactions = this.data.transactions.map((tx) => {
            if (tx.id !== id || !canTransition(tx.status, event)) {
                return tx;
            }

            const next = transition(tx, event, at);
            const body = {
                event: `payment.${next.status}`,
                ref: next.ref,
                merchant_id: next.merchantId,
                method: next.method,
                amount: next.amount,
                fee: next.fee,
                status: next.status,
                at,
            };
            this.callbacks = [`POST https://merchant.example/callback\n${JSON.stringify(body, null, 2)}`, ...this.callbacks].slice(0, 8);

            return next;
        });
    }

    create(merchantId: string, method: Method, amount: number): void {
        const seq = this.data.seq + 1;
        const tx = createTransaction(merchantId, method, Math.round(amount), new Date(), seq);
        this.data.transactions = [tx, ...this.data.transactions];
        this.data.seq = seq;
        this.checkoutId = tx.id;
    }

    /** Tick the clock for countdowns. Browser-only; returns the cleanup. */
    start(): () => void {
        const timer = setInterval(() => (this.now = new Date()), 1000);

        return () => clearInterval(timer);
    }

    reset(): void {
        this.data = fresh();
        this.checkoutId = null;
        this.callbacks = [];
    }
}

export const payments = new PaymentsStore();
