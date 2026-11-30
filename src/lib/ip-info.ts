/**
 * "Check my IP" without a backend. Cloudflare answers /cdn-cgi/trace on every
 * proxied site with the visitor's IP and country, so the page asks its own
 * origin. ipwho.is (free, CORS-enabled) then adds city, region and ISP.
 */

export const FALLBACK_TRACE_URL = 'https://www.cloudflare.com/cdn-cgi/trace';
export const IPWHO_API = 'https://ipwho.is';

export interface TraceInfo {
    ip: string;
    countryCode: string | null;
    colo: string | null;
}

/** Parse Cloudflare's key=value trace text. */
export function parseTrace(text: string): TraceInfo | null {
    const fields = new Map<string, string>();

    for (const line of text.split(/\r?\n/)) {
        const separator = line.indexOf('=');

        if (separator > 0) {
            fields.set(line.slice(0, separator).trim(), line.slice(separator + 1).trim());
        }
    }

    const ip = fields.get('ip');

    if (!ip) {
        return null;
    }

    const loc = fields.get('loc');

    return { ip, countryCode: loc && loc !== 'XX' && loc !== 'T1' ? loc.toUpperCase() : null, colo: fields.get('colo') ?? null };
}

/** Same-origin trace on the deployed site; Cloudflare's own in local dev where no proxy sits in front. */
export function traceUrl(hostname: string): string {
    return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname) ? FALLBACK_TRACE_URL : '/cdn-cgi/trace';
}

export function countryName(code: string | null): string | null {
    if (!code) {
        return null;
    }

    try {
        return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
    } catch {
        return code;
    }
}

export interface IpDetails {
    country: string | null;
    countryCode: string | null;
    region: string | null;
    city: string | null;
    isp: string | null;
    asn: number | null;
    flag: string | null;
}

function text(value: unknown): string | null {
    return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/** Parse an ipwho.is body; null when the lookup did not succeed. */
export function parseIpWho(body: unknown): IpDetails | null {
    const data = (body ?? {}) as Record<string, unknown>;

    if (data.success !== true) {
        return null;
    }

    const connection = (data.connection ?? {}) as Record<string, unknown>;
    const flag = (data.flag ?? {}) as Record<string, unknown>;

    return {
        country: text(data.country),
        countryCode: text(data.country_code),
        region: text(data.region),
        city: text(data.city),
        isp: text(connection.isp) ?? text(connection.org),
        asn: typeof connection.asn === 'number' ? connection.asn : null,
        flag: text(flag.emoji),
    };
}

export async function fetchTrace(hostname: string): Promise<TraceInfo | null> {
    const attempt = async (url: string) => {
        const response = await fetch(url, { cache: 'no-store' });

        return response.ok ? parseTrace(await response.text()) : null;
    };

    try {
        return (await attempt(traceUrl(hostname))) ?? (await attempt(FALLBACK_TRACE_URL));
    } catch {
        try {
            return await attempt(FALLBACK_TRACE_URL);
        } catch {
            return null;
        }
    }
}

export async function fetchIpDetails(ip: string): Promise<IpDetails | null> {
    try {
        const response = await fetch(`${IPWHO_API}/${encodeURIComponent(ip)}`);

        return response.ok ? parseIpWho(await response.json()) : null;
    } catch {
        return null;
    }
}
