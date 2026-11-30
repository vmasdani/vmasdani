import { describe, expect, it } from 'vitest';
import { countryName, FALLBACK_TRACE_URL, parseIpWho, parseTrace, traceUrl } from './ip-info';

describe('parseTrace', () => {
    it('reads ip, country and colo from the trace text', () => {
        expect(parseTrace('fl=1\nh=example.com\nip=203.0.113.7\ncolo=SIN\nloc=ID\n')).toEqual({ ip: '203.0.113.7', countryCode: 'ID', colo: 'SIN' });
    });

    it('drops unknown/Tor country codes and rejects text without an ip', () => {
        expect(parseTrace('ip=1.2.3.4\nloc=XX')?.countryCode).toBeNull();
        expect(parseTrace('<html>nope</html>')).toBeNull();
    });
});

describe('traceUrl', () => {
    it('uses the same origin except on localhost', () => {
        expect(traceUrl('vmasdani.my.id')).toBe('/cdn-cgi/trace');
        expect(traceUrl('localhost')).toBe(FALLBACK_TRACE_URL);
    });
});

describe('parseIpWho', () => {
    it('maps location and ISP fields', () => {
        expect(
            parseIpWho({
                success: true,
                country: 'Australia',
                country_code: 'AU',
                region: 'Queensland',
                city: 'Brisbane',
                flag: { emoji: '🇦🇺' },
                connection: { asn: 13335, isp: 'Cloudflare, Inc.' },
            }),
        ).toEqual({
            country: 'Australia',
            countryCode: 'AU',
            region: 'Queensland',
            city: 'Brisbane',
            isp: 'Cloudflare, Inc.',
            asn: 13335,
            flag: '🇦🇺',
        });
    });

    it('returns null when the lookup failed', () => {
        expect(parseIpWho({ success: false, message: 'Reserved range' })).toBeNull();
    });
});

describe('countryName', () => {
    it('expands ISO codes', () => {
        expect(countryName('ID')).toBe('Indonesia');
        expect(countryName(null)).toBeNull();
    });
});
