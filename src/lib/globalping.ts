/**
 * Ping from probes around the world through the public Globalping API
 * (https://globalping.io). The browser talks to it directly: anonymous use is
 * rate-limited per visitor IP, so this site never sends ping traffic itself.
 */

export const GLOBALPING_API = 'https://api.globalping.io/v1/measurements';

export const MAX_PROBES = 5;
export const MAX_PACKETS = 8;

export interface PingRequestOptions {
    target: string;
    location: string;
    probes: number;
    packets: number;
}

export interface PingMeasurementRequest {
    type: 'ping';
    target: string;
    limit: number;
    locations: { magic: string }[];
    measurementOptions: { packets: number };
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, Math.round(Number.isFinite(value) ? value : min)));
}

/** Build the POST body. An empty location means "anywhere in the world". */
export function buildPingRequest({ target, location, probes, packets }: PingRequestOptions): PingMeasurementRequest {
    return {
        type: 'ping',
        target,
        limit: clamp(probes, 1, MAX_PROBES),
        locations: [{ magic: location.trim() || 'world' }],
        measurementOptions: { packets: clamp(packets, 1, MAX_PACKETS) },
    };
}

export interface ProbeSummary {
    city: string;
    country: string;
    network: string;
    asn: number | null;
    status: string;
    resolvedAddress: string | null;
    min: number | null;
    avg: number | null;
    max: number | null;
    loss: number | null;
    received: number | null;
    sent: number | null;
    rawOutput: string;
}

export interface MeasurementSummary {
    id: string;
    status: string;
    finished: boolean;
    probes: ProbeSummary[];
}

interface RawProbeResult {
    probe?: { city?: string; country?: string; network?: string; asn?: number };
    result?: {
        status?: string;
        rawOutput?: string;
        resolvedAddress?: string | null;
        stats?: { min?: number | null; avg?: number | null; max?: number | null; loss?: number | null; rcv?: number | null; total?: number | null };
    };
}

function numberOrNull(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Flatten a GET /v1/measurements/{id} body into per-probe rows. */
export function summarizeMeasurement(body: unknown): MeasurementSummary {
    const measurement = (body ?? {}) as { id?: string; status?: string; results?: RawProbeResult[] };
    const status = measurement.status ?? 'unknown';

    return {
        id: measurement.id ?? '',
        status,
        finished: status !== 'in-progress',
        probes: (measurement.results ?? []).map(({ probe = {}, result = {} }) => ({
            city: probe.city ?? '',
            country: probe.country ?? '',
            network: probe.network ?? '',
            asn: numberOrNull(probe.asn),
            status: result.status ?? 'in-progress',
            resolvedAddress: result.resolvedAddress ?? null,
            min: numberOrNull(result.stats?.min),
            avg: numberOrNull(result.stats?.avg),
            max: numberOrNull(result.stats?.max),
            loss: numberOrNull(result.stats?.loss),
            received: numberOrNull(result.stats?.rcv),
            sent: numberOrNull(result.stats?.total),
            rawOutput: result.rawOutput ?? '',
        })),
    };
}

/** Human-readable message for a non-2xx Globalping response. */
export function globalpingError(status: number, body: unknown): string {
    const message = (body as { error?: { message?: unknown } } | null)?.error?.message;

    if (status === 429) {
        return 'Globalping rate limit reached for your IP address. Wait a while and try again.';
    }

    if (typeof message === 'string' && message !== '') {
        return message;
    }

    return `Globalping answered HTTP ${status}.`;
}

type Outcome<T> = { data: T; failure: null } | { data: null; failure: string };

/** Start a measurement; resolves to its id. */
export async function createPingMeasurement(options: PingRequestOptions): Promise<Outcome<string>> {
    try {
        const response = await fetch(GLOBALPING_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(buildPingRequest(options)),
        });
        const body: unknown = await response.json().catch(() => null);

        if (!response.ok) {
            return { data: null, failure: globalpingError(response.status, body) };
        }

        const id = (body as { id?: unknown } | null)?.id;

        return typeof id === 'string' ? { data: id, failure: null } : { data: null, failure: 'Globalping returned an unexpected response.' };
    } catch {
        return { data: null, failure: 'Could not reach the Globalping API.' };
    }
}

/** Poll a measurement until every probe finished (or the deadline passes). */
export async function waitForMeasurement(
    id: string,
    onProgress: (summary: MeasurementSummary) => void,
    { intervalMs = 500, timeoutMs = 30000 } = {},
): Promise<Outcome<MeasurementSummary>> {
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
        try {
            const response = await fetch(`${GLOBALPING_API}/${encodeURIComponent(id)}`);
            const body: unknown = await response.json().catch(() => null);

            if (!response.ok) {
                return { data: null, failure: globalpingError(response.status, body) };
            }

            const summary = summarizeMeasurement(body);
            onProgress(summary);

            if (summary.finished) {
                return { data: summary, failure: null };
            }
        } catch {
            return { data: null, failure: 'Lost connection to the Globalping API.' };
        }

        await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    return { data: null, failure: 'The measurement did not finish in time.' };
}
