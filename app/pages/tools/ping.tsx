import Seo from '@/components/seo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import SiteLayout from '@/layouts/site-layout';
import { normalizeHost } from '@/lib/dns-lookup';
import { createPingMeasurement, MAX_PACKETS, MAX_PROBES, waitForMeasurement, type MeasurementSummary, type ProbeSummary } from '@/lib/globalping';
import { InfoIcon, WarningOctagonIcon } from '@phosphor-icons/react';
import { FormEvent, useState } from 'react';

function ms(value: number | null): string {
    return value === null ? '—' : `${value.toFixed(1)} ms`;
}

export default function PingTool() {
    const [host, setHost] = useState('1.1.1.1');
    const [location, setLocation] = useState('world');
    const [probes, setProbes] = useState('3');
    const [packets, setPackets] = useState('4');
    const [loading, setLoading] = useState(false);
    const [measurement, setMeasurement] = useState<MeasurementSummary | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [showRaw, setShowRaw] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();

        const target = normalizeHost(host);

        if (!target) {
            setFailure('Enter a valid hostname or IP address.');

            return;
        }

        setLoading(true);
        setFailure(null);
        setMeasurement(null);

        const created = await createPingMeasurement({ target, location, probes: Number(probes), packets: Number(packets) });

        if (created.failure !== null) {
            setFailure(created.failure);
            setLoading(false);

            return;
        }

        const finished = await waitForMeasurement(created.data, setMeasurement);

        if (finished.failure !== null) {
            setFailure(finished.failure);
        }

        setLoading(false);
    };

    return (
        <SiteLayout>
            <Seo title="Ping" description="Ping any host from probes around the world and compare latency and packet loss per location." />

            <div className="space-y-6">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">Online Ping</h1>
                    <p className="text-muted-foreground text-sm">
                        Send ICMP echo requests from Globalping probes around the world and compare latency and packet loss.
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <Card>
                        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.5fr_auto_auto_auto] lg:items-end">
                            <div className="grid gap-2">
                                <Label htmlFor="host">Host</Label>
                                <Input id="host" value={host} onChange={(event) => setHost(event.target.value)} placeholder="example.com" required />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="location">From</Label>
                                <Input
                                    id="location"
                                    value={location}
                                    onChange={(event) => setLocation(event.target.value)}
                                    placeholder="world, Jakarta, Europe, AS13335..."
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="probes">Probes</Label>
                                <Input
                                    id="probes"
                                    type="number"
                                    min={1}
                                    max={MAX_PROBES}
                                    value={probes}
                                    onChange={(event) => setProbes(event.target.value)}
                                    className="w-20"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="packets">Packets</Label>
                                <Input
                                    id="packets"
                                    type="number"
                                    min={1}
                                    max={MAX_PACKETS}
                                    value={packets}
                                    onChange={(event) => setPackets(event.target.value)}
                                    className="w-20"
                                />
                            </div>
                            <Button type="submit" disabled={loading}>
                                {loading ? 'Pinging...' : 'Ping'}
                            </Button>
                        </CardContent>
                    </Card>
                </form>

                <Alert>
                    <InfoIcon />
                    <AlertTitle>Runs on Globalping, not this site</AlertTitle>
                    <AlertDescription>
                        Your browser asks the free{' '}
                        <a href="https://globalping.io" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                            Globalping
                        </a>{' '}
                        network to ping from its probes. Anonymous use is rate-limited per visitor IP address (roughly 250 probe tests per hour).
                    </AlertDescription>
                </Alert>

                {failure && (
                    <Alert variant="destructive">
                        <WarningOctagonIcon />
                        <AlertTitle>Request failed</AlertTitle>
                        <AlertDescription>{failure}</AlertDescription>
                    </Alert>
                )}

                {measurement && measurement.probes.length > 0 && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge variant={measurement.finished ? 'default' : 'secondary'}>{measurement.finished ? 'Finished' : 'Running...'}</Badge>
                            <Button variant="ghost" size="sm" onClick={() => setShowRaw((value) => !value)}>
                                {showRaw ? 'Hide raw output' : 'Show raw output'}
                            </Button>
                        </div>

                        <div className="overflow-x-auto rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Probe</TableHead>
                                        <TableHead>Network</TableHead>
                                        <TableHead className="text-right">Min</TableHead>
                                        <TableHead className="text-right">Avg</TableHead>
                                        <TableHead className="text-right">Max</TableHead>
                                        <TableHead className="text-right">Loss</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {measurement.probes.map((probe, index) => (
                                        <ProbeRow key={`${probe.city}-${probe.asn}-${index}`} probe={probe} />
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        {showRaw &&
                            measurement.probes.map(
                                (probe, index) =>
                                    probe.rawOutput && (
                                        <div key={`raw-${index}`} className="space-y-1">
                                            <div className="text-muted-foreground text-xs">
                                                {probe.city}, {probe.country} · {probe.network}
                                            </div>
                                            <pre className="bg-muted/50 text-foreground overflow-x-auto rounded-md border p-4 text-xs/relaxed">
                                                <code>{probe.rawOutput}</code>
                                            </pre>
                                        </div>
                                    ),
                            )}
                    </div>
                )}
            </div>
        </SiteLayout>
    );
}

function ProbeRow({ probe }: { probe: ProbeSummary }) {
    const failed = probe.status === 'failed' || (probe.received === 0 && probe.sent !== null);

    return (
        <TableRow>
            <TableCell>
                <div className="font-medium">{[probe.city, probe.country].filter(Boolean).join(', ') || 'Unknown'}</div>
                {probe.resolvedAddress && <div className="text-muted-foreground text-xs">{probe.resolvedAddress}</div>}
            </TableCell>
            <TableCell className="text-muted-foreground text-sm">
                {probe.network}
                {probe.asn !== null && <span className="text-xs"> (AS{probe.asn})</span>}
            </TableCell>
            <TableCell className="text-right tabular-nums">{ms(probe.min)}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{ms(probe.avg)}</TableCell>
            <TableCell className="text-right tabular-nums">{ms(probe.max)}</TableCell>
            <TableCell className="text-right">
                {probe.status === 'in-progress' ? (
                    <span className="text-muted-foreground text-xs">...</span>
                ) : (
                    <Badge variant={failed ? 'destructive' : probe.loss ? 'secondary' : 'outline'}>
                        {probe.loss === null ? '—' : `${probe.loss}%`}
                    </Badge>
                )}
            </TableCell>
        </TableRow>
    );
}
