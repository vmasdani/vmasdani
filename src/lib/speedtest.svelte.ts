import { initialSpeedtestSnapshot, runSpeedtest, type SpeedtestSnapshot } from './speedtest.ts';

/**
 * Reactive wrapper around runSpeedtest for the speed test page. Browser-only:
 * call start() from an event handler and stop() on unmount.
 */
export class SpeedtestRunner {
    snapshot = $state<SpeedtestSnapshot>({ ...initialSpeedtestSnapshot });

    #cancel: (() => void) | null = null;

    get isRunning(): boolean {
        return this.snapshot.phase === 'ping' || this.snapshot.phase === 'download' || this.snapshot.phase === 'upload';
    }

    start(): void {
        this.#cancel?.();
        this.snapshot = { ...initialSpeedtestSnapshot, phase: 'ping' };
        this.#cancel = runSpeedtest((patch) => (this.snapshot = { ...this.snapshot, ...patch }));
    }

    stop(): void {
        this.#cancel?.();
        this.#cancel = null;
        this.snapshot = { ...this.snapshot, phase: 'idle', mbps: 0, progress: 0 };
    }

    /** Cancel any running test without touching state (component teardown). */
    dispose(): void {
        this.#cancel?.();
        this.#cancel = null;
    }
}
