import Seo from '@/components/seo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import SiteLayout from '@/layouts/site-layout';
import { isIPv4, normalizeHost, resolveIPv4 } from '@/lib/dns-lookup';
import { lookupInternetDb, serviceName, type InternetDbReport } from '@/lib/port-scan';
import { InfoIcon, WarningOctagonIcon } from '@phosphor-icons/react';
import { FormEvent, useState } from 'react';

type ScanState = { kind: 'idle' } | { kind: 'found'; host: string; report: InternetDbReport } | { kind: 'none'; host: string; ip: string };

export default function PortScannerTool() {
    const [host, setHost] = useState('scanme.nmap.org');
    const [loading, setLoading] = useState(false);
    const [state, setState] = useState<ScanState>({ kind: 'idle' });
    const [failure, setFailure] = useState<string | null>(null);

    const submit = async (event: FormEvent) => {
        event.preventDefault();

        const target = normalizeHost(host);

        if (!target) {
            setFailure('Enter a valid hostname or IPv4 address.');

            return;
        }

        setLoading(true);
        setFailure(null);
        setState({ kind: 'idle' });

        try {
            const [ip] = isIPv4(target) ? [target] : await resolveIPv4(target);

            if (!ip) {
                setFailure(`${target} has no IPv4 (A) record to look up.`);

                return;
            }

            const outcome = await lookupInternetDb(ip);

            if (outcome.kind === 'error') {
                setFailure(outcome.message);
            } else if (outcome.kind === 'none') {
                setState({ kind: 'none', host: target, ip });
            } else {
                setState({ kind: 'found', host: target, report: outcome.report });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <SiteLayout>
            <Seo title="Port Scanner" description="See which ports of a host are known to be open, from Shodan's Internet-wide scan data." />

            <div className="space-y-6">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">Port Scanner</h1>
                    <p className="text-muted-foreground text-sm">
                        Look up the open ports, hostnames, CPEs and known vulnerabilities Shodan has recorded for a host.
                    </p>
                </div>

                <form onSubmit={submit}>
                    <Card>
                        <CardContent className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                            <div className="grid gap-2">
                                <Label htmlFor="host">Host or IPv4</Label>
                                <Input id="host" value={host} onChange={(event) => setHost(event.target.value)} placeholder="example.com" required />
                            </div>
                            <Button type="submit" disabled={loading}>
                                {loading ? 'Looking up...' : 'Scan'}
                            </Button>
                        </CardContent>
                    </Card>
                </form>

                <Alert>
                    <InfoIcon />
                    <AlertTitle>Passive lookup via Shodan InternetDB</AlertTitle>
                    <AlertDescription>
                        Nothing is sent to the target from your browser or from this site. Results come from{' '}
                        <a href="https://internetdb.shodan.io" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                            Shodan InternetDB
                        </a>
                        , which reports what Shodan's own scanners last observed (updated roughly weekly). Hostnames are resolved to IPv4 over
                        DNS-over-HTTPS first.
                    </AlertDescription>
                </Alert>

                {failure && (
                    <Alert variant="destructive">
                        <WarningOctagonIcon />
                        <AlertTitle>Lookup failed</AlertTitle>
                        <AlertDescription>{failure}</AlertDescription>
                    </Alert>
                )}

                {state.kind === 'none' && (
                    <p className="text-muted-foreground rounded-md border border-dashed p-6 text-center text-sm">
                        Shodan has no open ports on record for {state.host} ({state.ip}).
                    </p>
                )}

                {state.kind === 'found' && <Report host={state.host} report={state.report} />}
            </div>
        </SiteLayout>
    );
}

function Report({ host, report }: { host: string; report: InternetDbReport }) {
    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge>{report.ports.length} open</Badge>
                <span className="font-medium">{host}</span>
                {host !== report.ip && <span className="text-muted-foreground">({report.ip})</span>}
                {report.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                        {tag}
                    </Badge>
                ))}
            </div>

            {report.ports.length > 0 && (
                <div className="overflow-x-auto rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Port</TableHead>
                                <TableHead>State</TableHead>
                                <TableHead>Common service</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {report.ports.map((port) => (
                                <TableRow key={port}>
                                    <TableCell className="font-medium tabular-nums">{port}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline">open</Badge>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{serviceName(port) ?? '—'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
                <ListCard title="Hostnames" items={report.hostnames} />
                <ListCard title="Software (CPE)" items={report.cpes} />
                <ListCard title="Known vulnerabilities" items={report.vulns} danger />
            </div>
        </div>
    );
}

function ListCard({ title, items, danger = false }: { title: string; items: string[]; danger?: boolean }) {
    return (
        <Card>
            <CardContent className="space-y-2">
                <div className="text-muted-foreground text-xs">{title}</div>
                {items.length === 0 ? (
                    <div className="text-sm">—</div>
                ) : (
                    <div className="flex flex-wrap gap-1.5">
                        {items.map((item) => (
                            <Badge key={item} variant={danger ? 'destructive' : 'secondary'} className="max-w-full truncate">
                                {item}
                            </Badge>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
