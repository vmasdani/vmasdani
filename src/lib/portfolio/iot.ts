import { mulberry32 } from '#lib/portfolio/random.ts';

/**
 * In-browser smart-house simulation: an MQTT-style topic bus, simulated
 * sensors stepped on a virtual clock, a watering schedule, threshold rules
 * and sparkline paths. No network: the "broker" is a Map in memory.
 */

/** MQTT topic filter matching with `+` (one level) and `#` (rest, last level only). */
export function topicMatches(filter: string, topic: string): boolean {
    const f = filter.split('/');
    const t = topic.split('/');

    for (let i = 0; i < f.length; i++) {
        if (f[i] === '#') {
            return i === f.length - 1;
        }

        if (i >= t.length || (f[i] !== '+' && f[i] !== t[i])) {
            return false;
        }
    }

    return f.length === t.length;
}

export interface BusMessage {
    topic: string;
    payload: string;
    retain: boolean;
    at: number;
}

type Handler = (message: BusMessage) => void;

/** Minimal broker: publish/subscribe with wildcards and retained messages. */
export class TopicBus {
    #subs = new Set<{ filter: string; handler: Handler }>();
    #retained = new Map<string, BusMessage>();

    publish(topic: string, payload: string, { retain = false, at = Date.now() } = {}): void {
        if (topic.includes('+') || topic.includes('#')) {
            throw new Error('Wildcards are not allowed in a publish topic');
        }

        const message = { topic, payload, retain, at };

        if (retain) {
            this.#retained.set(topic, message);
        }

        for (const sub of this.#subs) {
            if (topicMatches(sub.filter, topic)) {
                sub.handler(message);
            }
        }
    }

    /** Subscribe; retained messages that match are delivered immediately. Returns unsubscribe. */
    subscribe(filter: string, handler: Handler): () => void {
        const sub = { filter, handler };
        this.#subs.add(sub);

        for (const message of this.#retained.values()) {
            if (topicMatches(filter, message.topic)) {
                handler(message);
            }
        }

        return () => this.#subs.delete(sub);
    }
}

export interface ScheduleEntry {
    id: string;
    /** "HH:MM" */
    start: string;
    minutes: number;
    enabled: boolean;
}

export function parseHm(value: string): number {
    const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());

    if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) {
        throw new Error(`Invalid time "${value}", expected HH:MM`);
    }

    return Number(match[1]) * 60 + Number(match[2]);
}

export function formatHm(minuteOfDay: number): string {
    const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;

    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** True when any enabled entry covers this minute of the day (windows may cross midnight). */
export function scheduleActive(entries: ScheduleEntry[], minuteOfDay: number): boolean {
    return entries.some((entry) => {
        if (!entry.enabled || entry.minutes <= 0) {
            return false;
        }

        const start = parseHm(entry.start);
        const offset = (((minuteOfDay - start) % 1440) + 1440) % 1440;

        return offset < entry.minutes;
    });
}

export type Metric = 'temperature' | 'humidity' | 'moisture' | 'power';

export interface Rule {
    id: string;
    metric: Metric;
    op: '>' | '<';
    threshold: number;
}

export type Readings = Record<Metric, number>;

/** Rules currently breached. */
export function evaluateRules(rules: Rule[], readings: Readings): Rule[] {
    return rules.filter((rule) => (rule.op === '>' ? readings[rule.metric] > rule.threshold : readings[rule.metric] < rule.threshold));
}

export type ValveMode = 'auto' | 'open' | 'closed';

export type Circuit = 'base' | 'lighting' | 'kitchen' | 'pump';

export const CIRCUIT_LABELS: Record<Circuit, string> = {
    base: 'Fridge, router & standby',
    lighting: 'Lighting & AC',
    kitchen: 'Kitchen & appliances',
    pump: 'Garden pump',
};

const zeroCircuits = (): Record<Circuit, number> => ({ base: 0, lighting: 0, kitchen: 0, pump: 0 });

export interface SimState {
    /** Virtual minutes since midnight of day 0. */
    minute: number;
    readings: Readings;
    valveOpen: boolean;
    /** Energy used today, watt-hours. */
    energyWh: number;
    /** Today's energy split by circuit, watt-hours (sums to energyWh up to rounding). */
    circuitsWh: Record<Circuit, number>;
    seed: number;
}

export const MOISTURE_LOW = 30;
export const MOISTURE_HIGH = 70;

export function initialSim(seed = 7): SimState {
    return {
        minute: 6 * 60 - 10,
        readings: { temperature: 26, humidity: 78, moisture: 42, power: 180 },
        valveOpen: false,
        energyWh: 0,
        circuitsWh: zeroCircuits(),
        seed,
    };
}

/** Valve decision: manual override wins; auto follows the schedule, plus a moisture guard. */
export function valveShouldOpen(mode: ValveMode, schedule: ScheduleEntry[], minuteOfDay: number, moisture: number, wasOpen: boolean): boolean {
    if (mode !== 'auto') {
        return mode === 'open';
    }

    if (moisture >= MOISTURE_HIGH) {
        return false;
    }

    if (scheduleActive(schedule, minuteOfDay)) {
        return true;
    }

    // Hysteresis: open below LOW, keep open until the soil recovers past LOW + 15.
    return moisture < MOISTURE_LOW || (wasOpen && moisture < MOISTURE_LOW + 15);
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Advance the simulation by `minutes` virtual minutes. Deterministic for a
 * given state (the seed advances with the clock).
 */
export function stepSim(state: SimState, minutes: number, mode: ValveMode, schedule: ScheduleEntry[]): SimState {
    const rng = mulberry32(state.seed);
    const minute = state.minute + minutes;
    const day = minute % 1440;
    // Diurnal curve: coolest ~05:00, hottest ~14:00.
    const phase = Math.sin(((day - 8 * 60) / 1440) * 2 * Math.PI);
    const noise = () => (rng() - 0.5) * 2;

    const temperature = round1(clamp(28 + phase * 5 + noise() * 0.4, 18, 40));
    const humidity = round1(clamp(70 - phase * 15 + noise() * 1.5, 30, 99));
    const valveOpen = valveShouldOpen(mode, schedule, day, state.readings.moisture, state.valveOpen);
    const dryRate = 0.04 + Math.max(0, temperature - 24) * 0.01;
    const moisture = round1(clamp(state.readings.moisture + (valveOpen ? 1.2 : -dryRate) * minutes, 5, 95));
    const isEvening = day >= 18 * 60 && day < 23 * 60;
    const spike = rng() < 0.03 ? 1600 + rng() * 500 : 0; // kettle / iron
    const lighting = isEvening ? 450 : 0;
    const pump = valveOpen ? 45 : 0;
    const power = Math.round(clamp(150 + lighting + pump + spike + noise() * 40, 60, 4000));
    const newDay = Math.floor(minute / 1440) !== Math.floor(state.minute / 1440);
    const energyWh = Math.round((newDay ? 0 : state.energyWh) + (power * minutes) / 60);
    const draw: Record<Circuit, number> = { lighting, pump, kitchen: Math.round(spike), base: 0 };
    draw.base = Math.max(0, power - draw.lighting - draw.pump - draw.kitchen);
    const previous = newDay ? zeroCircuits() : (state.circuitsWh ?? zeroCircuits());
    const circuitsWh = Object.fromEntries(
        (Object.keys(draw) as Circuit[]).map((c) => [c, Math.round(previous[c] + (draw[c] * minutes) / 60)]),
    ) as Record<Circuit, number>;

    return {
        minute,
        readings: { temperature, humidity, moisture, power },
        valveOpen,
        energyWh,
        circuitsWh,
        seed: (state.seed * 1103515245 + 12345) >>> 0,
    };
}

/** Append to a fixed-size history. */
export function pushSample(history: number[], value: number, max = 60): number[] {
    const next = [...history, value];

    return next.length > max ? next.slice(next.length - max) : next;
}

/** SVG path for a sparkline that fills a width x height box. */
export function sparklinePath(values: number[], width: number, height: number, pad = 2): string {
    if (values.length === 0) {
        return '';
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const stepX = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;

    return values
        .map((v, i) => {
            const x = pad + i * stepX;
            const y = height - pad - ((v - min) / span) * (height - pad * 2);

            return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');
}
