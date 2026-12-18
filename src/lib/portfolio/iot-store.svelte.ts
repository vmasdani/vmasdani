import {
    evaluateRules,
    formatHm,
    initialSim,
    pushSample,
    stepSim,
    TopicBus,
    type BusMessage,
    type Metric,
    type Rule,
    type ScheduleEntry,
    type SimState,
    type ValveMode,
} from '#lib/portfolio/iot.ts';

export interface IotConfig {
    mode: ValveMode;
    schedule: ScheduleEntry[];
    rules: Rule[];
}

export const metricInfo: Record<Metric, { label: string; unit: string; topic: string }> = {
    temperature: { label: 'Living room temperature', unit: '°C', topic: 'house/living/temperature' },
    humidity: { label: 'Living room humidity', unit: '%', topic: 'house/living/humidity' },
    moisture: { label: 'Garden soil moisture', unit: '%', topic: 'house/garden/moisture' },
    power: { label: 'Main meter power', unit: 'W', topic: 'house/meter/power' },
};

export const metrics = Object.keys(metricInfo) as Metric[];

const defaults = (): IotConfig => ({
    mode: 'auto',
    schedule: [
        { id: 's1', start: '06:00', minutes: 20, enabled: true },
        { id: 's2', start: '17:30', minutes: 15, enabled: true },
    ],
    rules: [
        { id: 'r1', metric: 'temperature', op: '>', threshold: 32 },
        { id: 'r2', metric: 'moisture', op: '<', threshold: 25 },
        { id: 'r3', metric: 'power', op: '>', threshold: 1500 },
    ],
});

const emptyHistory = (): Record<Metric, number[]> => ({ temperature: [], humidity: [], moisture: [], power: [] });

/**
 * Smart-house simulation shared by the demo's pages. The layout starts it, so
 * it keeps running while the visitor moves between pages. Only `config` is
 * persisted; the simulation restarts on each visit.
 */
class IotStore {
    config = $state<IotConfig>(defaults());
    sim = $state<SimState>(initialSim());
    playing = $state(true);
    speed = $state('5');
    log = $state<BusMessage[]>([]);
    alerts = $state<{ at: string; text: string }[]>([]);
    history = $state<Record<Metric, number[]>>(emptyHistory());
    readonly bus = new TopicBus();

    get breached(): Set<string> {
        return new Set(evaluateRules(this.config.rules, this.sim.readings).map((rule) => rule.id));
    }

    get clock(): string {
        return formatHm(this.sim.minute);
    }

    get day(): number {
        return Math.floor(this.sim.minute / 1440) + 1;
    }

    tick(): void {
        const before = this.breached;
        const wasOpen = this.sim.valveOpen;
        this.sim = stepSim(this.sim, Number(this.speed), this.config.mode, this.config.schedule);
        const at = Date.now();

        for (const metric of metrics) {
            this.history[metric] = pushSample(this.history[metric], this.sim.readings[metric], 72);
            this.bus.publish(metricInfo[metric].topic, String(this.sim.readings[metric]), { at });
        }

        if (wasOpen !== this.sim.valveOpen) {
            this.bus.publish('house/garden/valve', this.sim.valveOpen ? 'open' : 'closed', { retain: true, at });
        }

        for (const rule of evaluateRules(this.config.rules, this.sim.readings)) {
            if (!before.has(rule.id)) {
                const info = metricInfo[rule.metric];
                const text = `${info.label} ${rule.op} ${rule.threshold}${info.unit} (now ${this.sim.readings[rule.metric]})`;
                this.alerts = [{ at: `Day ${this.day} ${this.clock}`, text }, ...this.alerts].slice(0, 30);
                this.bus.publish('house/alerts', text, { at });
            }
        }
    }

    /** Send a valve command over the bus, like a dashboard would over MQTT. */
    command(mode: ValveMode): void {
        this.bus.publish('house/garden/valve/set', mode);
    }

    /** Start the broker subscriptions and the clock. Browser-only; returns the cleanup. */
    start(): () => void {
        const offCommands = this.bus.subscribe('house/garden/valve/set', (message) => {
            if (message.payload === 'auto' || message.payload === 'open' || message.payload === 'closed') {
                this.config.mode = message.payload;
            }
        });
        const offLog = this.bus.subscribe('#', (message) => (this.log = [message, ...this.log].slice(0, 60)));

        this.bus.publish('house/garden/valve', 'closed', { retain: true });

        for (let i = 0; i < 24; i++) {
            this.tick();
        }

        const timer = setInterval(() => this.playing && this.tick(), 1000);

        return () => {
            clearInterval(timer);
            offCommands();
            offLog();
        };
    }

    reset(): void {
        this.config = defaults();
        this.sim = initialSim();
        this.alerts = [];
        this.history = emptyHistory();
    }
}

export const iot = new IotStore();
