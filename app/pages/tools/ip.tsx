import Seo from '@/components/seo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import SiteLayout from '@/layouts/site-layout';
import { countryName, fetchIpDetails, fetchTrace, type IpDetails, type TraceInfo } from '@/lib/ip-info';
import { WarningOctagonIcon } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';

export default function IpTool() {
    const [loading, setLoading] = useState(true);
    const [trace, setTrace] = useState<TraceInfo | null>(null);
    const [details, setDetails] = useState<IpDetails | null>(null);
    const [failure, setFailure] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setFailure(null);
        setDetails(null);

        const found = await fetchTrace(window.location.hostname);
        setTrace(found);

        if (!found) {
            setFailure('Could not detect your IP address. Please try again.');
            setLoading(false);

            return;
        }

        // Enrichment is best-effort: the IP and country above already stand on their own.
        setDetails(await fetchIpDetails(found.ip));
        setLoading(false);
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const countryCode = details?.countryCode ?? trace?.countryCode ?? null;
    const country = details?.country ?? countryName(countryCode);

    return (
        <SiteLayout>
            <Seo title="Check My IP" description="See your public IP address, country, city and ISP." />

            <div className="space-y-6">
                <div className="flex items-end justify-between gap-4">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-semibold tracking-tight">Check My IP &amp; Country</h1>
                        <p className="text-muted-foreground text-sm">
                            Your public address as Cloudflare sees it, with city and ISP from ipwho.is. Nothing is logged by this site.
                        </p>
                    </div>
                    <Button variant="outline" onClick={load} disabled={loading}>
                        {loading ? 'Checking...' : 'Refresh'}
                    </Button>
                </div>

                {failure && (
                    <Alert variant="destructive">
                        <WarningOctagonIcon />
                        <AlertTitle>Request failed</AlertTitle>
                        <AlertDescription>{failure}</AlertDescription>
                    </Alert>
                )}

                {trace && (
                    <>
                        <div className="rounded-lg border p-6 text-center">
                            <div className="text-muted-foreground text-xs tracking-wide uppercase">Your IP address</div>
                            <div className="mt-2 text-3xl font-semibold break-all tabular-nums">{trace.ip}</div>
                            {country && (
                                <div className="text-muted-foreground mt-2 text-sm">
                                    {details?.flag ? `${details.flag} ` : ''}
                                    {details?.city ? `${details.city}, ` : ''}
                                    {details?.region ? `${details.region}, ` : ''}
                                    {country} {countryCode ? `(${countryCode})` : ''}
                                </div>
                            )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <Fact label="Country" value={country} />
                            <Fact label="Region" value={details?.region} />
                            <Fact label="City" value={details?.city} />
                            <Fact label="ISP" value={details?.isp ? `${details.isp}${details.asn ? ` (AS${details.asn})` : ''}` : null} />
                            <Fact label="Cloudflare data center" value={trace.colo} />
                        </div>

                        {!loading && !details && (
                            <p className="text-muted-foreground text-sm">City and ISP details are unavailable right now (ipwho.is did not answer).</p>
                        )}
                    </>
                )}
            </div>
        </SiteLayout>
    );
}

function Fact({ label, value }: { label: string; value?: string | null }) {
    return (
        <Card>
            <CardContent>
                <div className="text-muted-foreground text-xs">{label}</div>
                <div className="mt-1 font-medium">{value && value !== '' ? value : '—'}</div>
            </CardContent>
        </Card>
    );
}
