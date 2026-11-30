import { describe, expect, it } from 'vitest';
import { buildPingRequest, globalpingError, summarizeMeasurement } from './globalping';

describe('buildPingRequest', () => {
    it('defaults to the world and clamps probes and packets', () => {
        expect(buildPingRequest({ target: '1.1.1.1', location: ' ', probes: 99, packets: 0 })).toEqual({
            type: 'ping',
            target: '1.1.1.1',
            limit: 5,
            locations: [{ magic: 'world' }],
            measurementOptions: { packets: 1 },
        });
    });

    it('passes a free-text location as a magic filter', () => {
        expect(buildPingRequest({ target: 'example.com', location: 'Jakarta', probes: 2, packets: 3 }).locations).toEqual([{ magic: 'Jakarta' }]);
    });
});

describe('summarizeMeasurement', () => {
    it('flattens probe results', () => {
        const summary = summarizeMeasurement({
            id: 'abc',
            status: 'finished',
            results: [
                {
                    probe: { city: 'Helsinki', country: 'FI', network: 'Hetzner Online', asn: 24940 },
                    result: {
                        status: 'finished',
                        rawOutput: 'PING ...',
                        resolvedAddress: '1.1.1.1',
                        stats: { min: 16.75, avg: 22.7, max: 28.6, loss: 0, rcv: 2, total: 2 },
                    },
                },
            ],
        });

        expect(summary.finished).toBe(true);
        expect(summary.probes[0]).toMatchObject({ city: 'Helsinki', country: 'FI', asn: 24940, avg: 22.7, loss: 0, received: 2, sent: 2 });
    });

    it('treats in-progress measurements as unfinished and tolerates missing stats', () => {
        const summary = summarizeMeasurement({ id: 'x', status: 'in-progress', results: [{ probe: {}, result: { status: 'in-progress' } }] });

        expect(summary.finished).toBe(false);
        expect(summary.probes[0].avg).toBeNull();
    });
});

describe('globalpingError', () => {
    it('explains rate limits and surfaces API messages', () => {
        expect(globalpingError(429, null)).toMatch(/rate limit/i);
        expect(globalpingError(422, { error: { message: 'No suitable probes found.' } })).toBe('No suitable probes found.');
        expect(globalpingError(500, null)).toBe('Globalping answered HTTP 500.');
    });
});
