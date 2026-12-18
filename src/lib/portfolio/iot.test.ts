import {
    evaluateRules,
    formatHm,
    initialSim,
    parseHm,
    pushSample,
    scheduleActive,
    sparklinePath,
    stepSim,
    TopicBus,
    topicMatches,
    valveShouldOpen,
    type ScheduleEntry,
} from '#lib/portfolio/iot.ts';
import { describe, expect, it } from 'vitest';

describe('topic matching', () => {
    it('handles exact, + and # filters', () => {
        expect(topicMatches('house/garden/valve', 'house/garden/valve')).toBe(true);
        expect(topicMatches('house/+/valve', 'house/garden/valve')).toBe(true);
        expect(topicMatches('house/+', 'house/garden/valve')).toBe(false);
        expect(topicMatches('house/#', 'house/garden/valve')).toBe(true);
        // MQTT spec: 'sport/#' also matches the parent level 'sport'.
        expect(topicMatches('house/#', 'house')).toBe(true);
        expect(topicMatches('#', 'anything/at/all')).toBe(true);
        expect(topicMatches('house/garden', 'house/garden/valve')).toBe(false);
        expect(topicMatches('house/#/x', 'house/a/x')).toBe(false);
    });

    it('delivers to matching subscribers and replays retained messages', () => {
        const bus = new TopicBus();
        const got: string[] = [];

        bus.publish('house/garden/valve', 'closed', { retain: true, at: 1 });
        const off = bus.subscribe('house/+/valve', (m) => got.push(`${m.topic}=${m.payload}`));
        bus.publish('house/garden/valve', 'open', { at: 2 });
        bus.publish('house/kitchen/temp', '27', { at: 3 });
        off();
        bus.publish('house/garden/valve', 'closed', { at: 4 });

        expect(got).toEqual(['house/garden/valve=closed', 'house/garden/valve=open']);
        expect(() => bus.publish('house/+', 'x')).toThrow();
    });
});

describe('schedule', () => {
    const entries: ScheduleEntry[] = [
        { id: 'a', start: '06:00', minutes: 15, enabled: true },
        { id: 'b', start: '23:50', minutes: 20, enabled: true },
        { id: 'c', start: '12:00', minutes: 30, enabled: false },
    ];

    it('parses and formats HH:MM', () => {
        expect(parseHm('06:30')).toBe(390);
        expect(formatHm(390)).toBe('06:30');
        expect(formatHm(1440 + 5)).toBe('00:05');
        expect(() => parseHm('25:00')).toThrow();
    });

    it('covers windows, including across midnight, and skips disabled ones', () => {
        expect(scheduleActive(entries, parseHm('06:00'))).toBe(true);
        expect(scheduleActive(entries, parseHm('06:15'))).toBe(false);
        expect(scheduleActive(entries, parseHm('00:05'))).toBe(true);
        expect(scheduleActive(entries, parseHm('12:10'))).toBe(false);
    });

    it('decides the valve: manual override, schedule, then moisture guard with hysteresis', () => {
        expect(valveShouldOpen('open', [], 0, 90, false)).toBe(true);
        expect(valveShouldOpen('closed', entries, 360, 10, true)).toBe(false);
        expect(valveShouldOpen('auto', entries, 360, 50, false)).toBe(true);
        expect(valveShouldOpen('auto', entries, 360, 75, false)).toBe(false);
        expect(valveShouldOpen('auto', [], 600, 25, false)).toBe(true);
        expect(valveShouldOpen('auto', [], 600, 40, true)).toBe(true);
        expect(valveShouldOpen('auto', [], 600, 40, false)).toBe(false);
    });
});

describe('simulation', () => {
    it('is deterministic and keeps readings in range', () => {
        let a = initialSim();
        let b = initialSim();

        for (let i = 0; i < 300; i++) {
            a = stepSim(a, 5, 'auto', []);
            b = stepSim(b, 5, 'auto', []);
        }

        expect(a).toEqual(b);
        expect(a.readings.moisture).toBeGreaterThanOrEqual(5);
        // The per-circuit split adds up to today's energy (each circuit rounds separately).
        const split = Object.values(a.circuitsWh).reduce((n, wh) => n + wh, 0);
        expect(Math.abs(split - a.energyWh)).toBeLessThanOrEqual(300 * 4);
        expect(a.circuitsWh.lighting + a.circuitsWh.base).toBeGreaterThan(0);
        expect(a.readings.temperature).toBeLessThanOrEqual(40);
    });

    it('raises moisture while the valve is open', () => {
        const start = { ...initialSim(), readings: { ...initialSim().readings, moisture: 40 } };
        const next = stepSim(start, 10, 'open', []);

        expect(next.valveOpen).toBe(true);
        expect(next.readings.moisture).toBeGreaterThan(40);
    });

    it('evaluates threshold rules', () => {
        const readings = { temperature: 33, humidity: 60, moisture: 20, power: 500 };

        expect(
            evaluateRules(
                [
                    { id: 'hot', metric: 'temperature', op: '>', threshold: 32 },
                    { id: 'dry', metric: 'moisture', op: '<', threshold: 25 },
                    { id: 'load', metric: 'power', op: '>', threshold: 2000 },
                ],
                readings,
            ).map((r) => r.id),
        ).toEqual(['hot', 'dry']);
    });
});

describe('sparkline', () => {
    it('keeps a bounded history and draws inside the box', () => {
        expect(pushSample([1, 2, 3], 4, 3)).toEqual([2, 3, 4]);
        expect(sparklinePath([], 100, 20)).toBe('');
        expect(sparklinePath([0, 10], 100, 20)).toBe('M2.0 18.0 L98.0 2.0');
        expect(sparklinePath([5, 5], 100, 20)).toBe('M2.0 18.0 L98.0 18.0');
    });
});
