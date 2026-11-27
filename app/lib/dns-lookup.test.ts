import { describe, expect, it } from 'vitest';
import { buildLookupUrl, isIPv4, isIPv6, lookupName, normalizeHost, parseLookup, ptrName } from './dns-lookup';

describe('normalizeHost', () => {
    it('accepts hostnames, IPs and pasted URLs', () => {
        expect(normalizeHost(' Example.COM. ')).toBe('example.com');
        expect(normalizeHost('https://example.com:8443/path?q=1')).toBe('example.com');
        expect(normalizeHost('example.com:443')).toBe('example.com');
        expect(normalizeHost('1.1.1.1')).toBe('1.1.1.1');
        expect(normalizeHost('[2606:4700::1111]:53')).toBe('2606:4700::1111');
        expect(normalizeHost('2606:4700::1111')).toBe('2606:4700::1111');
    });

    it('rejects malformed hosts and shell metacharacters', () => {
        expect(normalizeHost('')).toBeNull();
        expect(normalizeHost('exa mple.com')).toBeNull();
        expect(normalizeHost('example.com;rm -rf /')).toBeNull();
        expect(normalizeHost('-bad.example.com')).toBeNull();
        expect(normalizeHost('999.1.1.1')).toBeNull();
    });
});

describe('ip helpers', () => {
    it('detects IPv4 and IPv6', () => {
        expect(isIPv4('10.0.0.1')).toBe(true);
        expect(isIPv4('01.0.0.1')).toBe(false);
        expect(isIPv6('::1')).toBe(true);
        expect(isIPv6('example.com')).toBe(false);
    });

    it('builds reverse lookup names', () => {
        expect(ptrName('1.2.3.4')).toBe('4.3.2.1.in-addr.arpa');
        expect(ptrName('2001:db8::1')).toBe('1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa');
        expect(ptrName('example.com')).toBeNull();
        expect(lookupName('8.8.8.8', 'PTR')).toBe('8.8.8.8.in-addr.arpa');
        expect(lookupName('example.com', 'A')).toBe('example.com');
    });
});

describe('parseLookup', () => {
    it('keeps the full answer chain with type names', () => {
        const result = parseLookup({
            Status: 0,
            Answer: [
                { name: 'www.example.com.', type: 5, TTL: 300, data: 'example.com.' },
                { name: 'example.com.', type: 1, TTL: 60, data: '93.184.215.14' },
            ],
        });

        expect(result.status).toBe('ok');
        expect(result.records).toEqual([
            { name: 'www.example.com', type: 'CNAME', ttl: 300, data: 'example.com' },
            { name: 'example.com', type: 'A', ttl: 60, data: '93.184.215.14' },
        ]);
    });

    it('reports NXDOMAIN, empty answers and malformed bodies', () => {
        expect(parseLookup({ Status: 3 }).rcode).toBe('NXDOMAIN');
        expect(parseLookup({ Status: 0 }).status).toBe('empty');
        expect(parseLookup({ Status: 2 }).status).toBe('error');
        expect(parseLookup(null).status).toBe('error');
    });

    it('unquotes TXT data', () => {
        expect(parseLookup({ Status: 0, Answer: [{ name: 'a.', type: 16, data: '"v=spf1 ~all"' }] }).records[0].data).toBe('v=spf1 ~all');
    });

    it('targets the Cloudflare DoH JSON endpoint', () => {
        expect(buildLookupUrl('example.com', 'MX')).toBe('https://cloudflare-dns.com/dns-query?name=example.com&type=MX');
    });
});
