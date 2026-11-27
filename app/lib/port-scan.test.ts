import { describe, expect, it } from 'vitest';
import { parseInternetDb, serviceName } from './port-scan';

describe('parseInternetDb', () => {
    it('returns a sorted port report', () => {
        const outcome = parseInternetDb(200, {
            ip: '1.1.1.1',
            ports: [443, 53, 80],
            hostnames: ['one.one.one.one'],
            cpes: [],
            tags: ['pqc'],
            vulns: [],
        });

        expect(outcome).toEqual({
            kind: 'found',
            report: { ip: '1.1.1.1', ports: [53, 80, 443], hostnames: ['one.one.one.one'], cpes: [], tags: ['pqc'], vulns: [] },
        });
    });

    it('treats 404 as no known data', () => {
        expect(parseInternetDb(404, { detail: 'No information available' })).toEqual({ kind: 'none' });
    });

    it('reports rate limits and unexpected bodies as errors', () => {
        expect(parseInternetDb(429, null).kind).toBe('error');
        expect(parseInternetDb(500, { detail: 'boom' })).toEqual({ kind: 'error', message: 'InternetDB lookup failed: boom.' });
    });
});

describe('serviceName', () => {
    it('names well-known ports', () => {
        expect(serviceName(22)).toBe('ssh');
        expect(serviceName(65000)).toBeNull();
    });
});
