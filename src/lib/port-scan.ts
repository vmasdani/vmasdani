/**
 * Known open ports for an IP from Shodan InternetDB (https://internetdb.shodan.io),
 * a free, keyless, CORS-enabled API. It is passive: it reports what Shodan's
 * own Internet-wide scans last saw, so neither the visitor nor this site
 * sends any probe to the target.
 */

export const INTERNETDB_API = 'https://internetdb.shodan.io';

export interface InternetDbReport {
    ip: string;
    ports: number[];
    hostnames: string[];
    cpes: string[];
    tags: string[];
    vulns: string[];
}

export type InternetDbOutcome = { kind: 'found'; report: InternetDbReport } | { kind: 'none' } | { kind: 'error'; message: string };

function stringList(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/** Interpret an InternetDB response. 404 with {detail} means Shodan has no data for the IP. */
export function parseInternetDb(status: number, body: unknown): InternetDbOutcome {
    const data = (body ?? {}) as Record<string, unknown>;

    if (status === 404) {
        return { kind: 'none' };
    }

    if (status === 429) {
        return { kind: 'error', message: 'InternetDB rate limit reached. Try again in a moment.' };
    }

    if (status !== 200 || typeof data.ip !== 'string') {
        const detail = typeof data.detail === 'string' ? data.detail : `HTTP ${status}`;

        return { kind: 'error', message: `InternetDB lookup failed: ${detail}.` };
    }

    const ports = Array.isArray(data.ports) ? data.ports.filter((port): port is number => Number.isInteger(port)).sort((a, b) => a - b) : [];

    return {
        kind: 'found',
        report: {
            ip: data.ip,
            ports,
            hostnames: stringList(data.hostnames),
            cpes: stringList(data.cpes),
            tags: stringList(data.tags),
            vulns: stringList(data.vulns),
        },
    };
}

const SERVICES: Record<number, string> = {
    20: 'ftp-data',
    21: 'ftp',
    22: 'ssh',
    23: 'telnet',
    25: 'smtp',
    53: 'dns',
    67: 'dhcp',
    69: 'tftp',
    80: 'http',
    110: 'pop3',
    111: 'rpcbind',
    123: 'ntp',
    135: 'msrpc',
    137: 'netbios-ns',
    139: 'netbios-ssn',
    143: 'imap',
    161: 'snmp',
    179: 'bgp',
    389: 'ldap',
    443: 'https',
    445: 'smb',
    465: 'smtps',
    500: 'ike',
    514: 'syslog',
    587: 'submission',
    631: 'ipp',
    636: 'ldaps',
    993: 'imaps',
    995: 'pop3s',
    1194: 'openvpn',
    1433: 'mssql',
    1521: 'oracle',
    1701: 'l2tp',
    1723: 'pptp',
    1883: 'mqtt',
    2049: 'nfs',
    2082: 'cpanel',
    2083: 'cpanel-ssl',
    2086: 'whm',
    2087: 'whm-ssl',
    2095: 'webmail',
    2096: 'webmail-ssl',
    3000: 'http-alt',
    3306: 'mysql',
    3389: 'rdp',
    5060: 'sip',
    5432: 'postgresql',
    5900: 'vnc',
    6379: 'redis',
    8080: 'http-proxy',
    8443: 'https-alt',
    8880: 'http-alt',
    9200: 'elasticsearch',
    11211: 'memcached',
    27017: 'mongodb',
};

/** Conventional service name for a port, or null when it has no common assignment. */
export function serviceName(port: number): string | null {
    return SERVICES[port] ?? null;
}

export async function lookupInternetDb(ip: string): Promise<InternetDbOutcome> {
    try {
        const response = await fetch(`${INTERNETDB_API}/${encodeURIComponent(ip)}`, { headers: { Accept: 'application/json' } });
        const body: unknown = await response.json().catch(() => null);

        return parseInternetDb(response.status, body);
    } catch {
        return { kind: 'error', message: 'Could not reach InternetDB.' };
    }
}
