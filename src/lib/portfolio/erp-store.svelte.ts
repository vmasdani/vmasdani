import { seedErp, type ErpState } from '#lib/portfolio/erp.ts';

/** Supply-chain state (purchasing, stock, production) of the EPC ERP demo, shared by the demo's pages; persisted by its layout. */
class ErpStore {
    data = $state<ErpState>(seedErp());
    error = $state<string | null>(null);

    /** Apply a pure ERP action; a thrown rule violation becomes the error banner. */
    run(action: (state: ErpState) => ErpState): boolean {
        try {
            this.data = action(this.data);
            this.error = null;

            return true;
        } catch (err) {
            this.error = err instanceof Error ? err.message : String(err);

            return false;
        }
    }

    reset(): void {
        this.data = seedErp();
        this.error = null;
    }
}

export const erp = new ErpStore();
