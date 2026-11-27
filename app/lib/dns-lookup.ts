/**
 * DNS lookups over DNS-over-HTTPS (Cloudflare's application/dns-json API),
 * queried straight from the browser. No server is involved. Host parsing and
 * validation are shared by the ping, port scanner and DNS lookup tools.
 */

export const LOOKUP_RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT', 'SOA', 'CAA', 'PTR'] as const;

export type LookupRecordType = (typeof LOOKUP_RECORD_TYPES)[number];

const TYPE_NUMBERS: Record<LookupRecordType, number> = {
    A: 1,
    NS: 2,
    CNAME: 5,
    SOA: 6,
    PTR: 12,
    MX: 15,
    TXT: 16,
    AAAA: 28,
    CAA: 257,
};

const TYPE_NAMES = new Map<number, string>(Object.entries(TYPE_NUMBERS).map(([name, number]) => [number, name]));

export const DOH_ENDPOINT = 'https://cloudflare-dns.com/dns-query';

export function isIPv4(value: string): boolean {
    const parts = value.split('.');

    return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255 && String(Number(part)) === part);
}

export function isIPv6(value: string): boolean {
    if (!value.includes(':') || !/^[0-9a-f:.]+$/i.test(value)) {
        return false;
    }

    try {
        new URL(`http://[${value}]/`);

        return true;
    } catch {
        return false;
    }
}

export function isHostname(value: string): boolean {
    if (value.length === 0 || value.length > 253) {
        return false;
    }

    const labels = value.replace(/\.$/, '').split('.');

    return labels.length >= 1 && labels.every((label) => /^(?!-)[a-z0-9_-]{1,63}(?<!-)$/i.test(label)) && !/^\d+$/.test(labels[labels.length - 1]);
}

/**
 * Accepts a host, IP or pasted URL and returns the bare lowercase host, or
 * null when it is not a valid hostname or IP address.
 */
export function normalizeHost(input: string): string | null {
    let value = input.trim();

    if (value === '') {
        return null;
    }

    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
        try {
            value = new URL(value).hostname;
        } catch {
            return null;
        }
    }

    value = value.split('/')[0];

    if (value.startsWith('[') && value.includes(']')) {
        value = value.slice(1, value.indexOf(']'));
    } else if (!isIPv6(value) && /:\d+$/.test(value)) {
        value = value.replace(/:\d+$/, '');
    }

    value = value.toLowerCase().replace(/\.$/, '');

    return isIPv4(value) || isIPv6(value) || isHostname(value) ? value : null;
}

/** Reverse-lookup name for an IP: 1.2.3.4 -> 4.3.2.1.in-addr.arpa, IPv6 -> nibble .ip6.arpa. */
export function ptrName(ip: string): string | null {
    if (isIPv4(ip)) {
        return `${ip.split('.').reverse().join('.')}.in-addr.arpa`;
    }

    if (!isIPv6(ip)) {
        return null;
    }

    const [head, tail = ''] = ip.toLowerCase().split('::');
    const headGroups = head === '' ? [] : head.split(':');
    const tailGroups = tail === '' ? [] : tail.split(':');
    const missing = ip.includes('::') ? 8 - headGroups.length - tailGroups.length : 0;
    const groups = [...headGroups, ...Array<string>(missing).fill('0'), ...tailGroups];

    if (groups.length !== 8) {
        return null;
    }

    const nibbles = groups.map((group) => group.padStart(4, '0')).join('');

    return `${nibbles.split('').reverse().join('.')}.ip6.arpa`;
}

/** The DNS name actually queried: PTR lookups of an IP go to its reverse zone. */
export function lookupName(host: string, recordType: LookupRecordType): string {
    if (recordType === 'PTR') {
        return ptrName(host) ?? host;
    }

    return host;
}

export function buildLookupUrl(name: string, recordType: LookupRecordType): string {
    const url = new URL(DOH_ENDPOINT);

    url.searchParams.set('name', name);
    url.searchParams.set('type', recordType);

    return url.toString();
}

const RCODES: Record<number, string> = {
    0: 'NOERROR',
    1: 'FORMERR',
    2: 'SERVFAIL',
    3: 'NXDOMAIN',
    4: 'NOTIMP',
    5: 'REFUSED',
};

export interface LookupRecord {
    name: string;
    type: string;
    ttl: number | null;
    data: string;
}

export interface LookupResult {
    status: 'ok' | 'empty' | 'error';
    rcode: string;
    records: LookupRecord[];
    message: string | null;
}

interface DohJson {
    Status: number;
    Answer?: { name?: string; type: number; TTL?: number; data: string }[];
    Authority?: { name?: string; type: number; TTL?: number; data: string }[];
}

function cleanName(name: string): string {
    return name.endsWith('.') ? name.slice(0, -1) : name;
}

function formatData(type: string, data: string): string {
    const trimmed = data.trim();

    if (type === 'TXT') {
        return trimmed.replace(/^"(.*)"$/s, '$1').replace(/" "/g, '');
    }

    if (['CNAME', 'NS', 'PTR', 'MX'].includes(type)) {
        return cleanName(trimmed);
    }

    return trimmed;
}

/** Turn a DoH JSON body into display records. Answers of every type are kept (e.g. the CNAME chain before an A). */
export function parseLookup(body: unknown): LookupResult {
    const response = body as Partial<DohJson> | null;

    if (response === null || typeof response !== 'object' || typeof response.Status !== 'number') {
        return { status: 'error', rcode: 'UNKNOWN', records: [], message: 'Malformed DNS response.' };
    }

    const rcode = RCODES[response.Status] ?? `RCODE ${response.Status}`;

    if (response.Status === 3) {
        return { status: 'empty', rcode, records: [], message: 'NXDOMAIN: the name does not exist.' };
    }

    if (response.Status !== 0) {
        return { status: 'error', rcode, records: [], message: `DNS error (${rcode}).` };
    }

    const records = (response.Answer ?? []).map((answer) => {
        const type = TYPE_NAMES.get(answer.type) ?? `TYPE${answer.type}`;

        return {
            name: cleanName(answer.name ?? ''),
            type,
            ttl: typeof answer.TTL === 'number' ? answer.TTL : null,
            data: formatData(type, answer.data),
        };
    });

    if (records.length === 0) {
        return { status: 'empty', rcode, records: [], message: 'No records of this type.' };
    }

    return { status: 'ok', rcode, records, message: null };
}

/** Query Cloudflare DoH from the browser. */
export async function dnsLookup(host: string, recordType: LookupRecordType, timeoutMs = 6000): Promise<LookupResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(buildLookupUrl(lookupName(host, recordType), recordType), {
            headers: { Accept: 'application/dns-json' },
            signal: controller.signal,
        });

        if (!response.ok) {
            return { status: 'error', rcode: 'UNKNOWN', records: [], message: `Resolver answered HTTP ${response.status}.` };
        }

        return parseLookup(await response.json());
    } catch (exception) {
        const message =
            exception instanceof DOMException && exception.name === 'AbortError' ? 'The DNS query timed out.' : 'Could not reach the DNS resolver.';

        return { status: 'error', rcode: 'UNKNOWN', records: [], message };
    } finally {
        clearTimeout(timer);
    }
}

/** Resolve a hostname to its IPv4 addresses (IPs are returned as-is). */
export async function resolveIPv4(host: string): Promise<string[]> {
    if (isIPv4(host)) {
        return [host];
    }

    const result = await dnsLookup(host, 'A');

    return result.records.filter((record) => record.type === 'A').map((record) => record.data);
}
