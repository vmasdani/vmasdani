import Seo from '@/components/seo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import SiteLayout from '@/layouts/site-layout';
import {
    dnsLookup,
    isIPv4,
    isIPv6,
    LOOKUP_RECORD_TYPES,
    lookupName,
    normalizeHost,
    type LookupRecordType,
    type LookupResult,
} from '@/lib/dns-lookup';
import { WarningOctagonIcon } from '@phosphor-icons/react';
import { FormEvent, useState } from 'react';

export default function NslookupTool() {
    const [host, setHost] = useState('example.com');
    const [recordType, setRecordType] = useState<LookupRecordType>('A');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<(LookupResult & { queried: string; type: LookupRecordType }) | null>(null);
    const [failure, setFailure] = useState<string | null>(null);

    const submit = async (event: FormEvent) => {
        event.preventDefault();

        const target = normalizeHost(host);

        if (!target) {
            setFailure('Enter a valid hostname or IP address.');

            return;
        }

        // An IP only makes sense as a reverse (PTR) lookup.
        const type: LookupRecordType = isIPv4(target) || isIPv6(target) ? 'PTR' : recordType;

        setRecordType(type);
        setLoading(true);
        setFailure(null);

        const lookup = await dnsLookup(target, type);

        setResult({ ...lookup, queried: lookupName(target, type), type });
        setFailure(lookup.status === 'error' ? lookup.message : null);
        setLoading(false);
    };

    return (
        <SiteLayout>
            <Seo
                title="DNS Lookup"
                description="Resolve A, AAAA, MX, TXT, NS, CNAME, SOA, CAA and PTR records over DNS-over-HTTPS, straight from your browser."
            />

            <div className="space-y-6">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">DNS Lookup</h1>
                    <p className="text-muted-foreground text-sm">
                        Query any record type through Cloudflare's DNS-over-HTTPS resolver (1.1.1.1). Enter an IP for a reverse (PTR) lookup.
                    </p>
                </div>

                <form onSubmit={submit}>
                    <Card>
                        <CardContent className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                            <div className="grid gap-2">
                                <Label htmlFor="host">Hostname or IP</Label>
                                <Input id="host" value={host} onChange={(event) => setHost(event.target.value)} placeholder="example.com" required />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="type">Record type</Label>
                                <Select value={recordType} onValueChange={(value) => setRecordType(value as LookupRecordType)}>
                                    <SelectTrigger id="type" className="w-full sm:w-28">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {LOOKUP_RECORD_TYPES.map((type) => (
                                            <SelectItem key={type} value={type}>
                                                {type}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button type="submit" disabled={loading}>
                                {loading ? 'Resolving...' : 'Lookup'}
                            </Button>
                        </CardContent>
                    </Card>
                </form>

                {failure && (
                    <Alert variant="destructive">
                        <WarningOctagonIcon />
                        <AlertTitle>Lookup failed</AlertTitle>
                        <AlertDescription>{failure}</AlertDescription>
                    </Alert>
                )}

                {result && result.status !== 'error' && (
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <Badge variant={result.status === 'ok' ? 'default' : 'secondary'}>{result.rcode}</Badge>
                            <span className="font-medium">{result.queried}</span>
                            <span className="text-muted-foreground">{result.type}</span>
                        </div>

                        {result.records.length === 0 ? (
                            <p className="text-muted-foreground rounded-md border border-dashed p-6 text-center text-sm">{result.message}</p>
                        ) : (
                            <div className="overflow-x-auto rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead className="text-right">TTL</TableHead>
                                            <TableHead>Data</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {result.records.map((record, index) => (
                                            <TableRow key={`${record.type}-${record.data}-${index}`}>
                                                <TableCell className="font-medium">{record.name}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline">{record.type}</Badge>
                                                </TableCell>
                                                <TableCell className="text-right tabular-nums">{record.ttl ?? '—'}</TableCell>
                                                <TableCell className="font-mono text-xs break-all whitespace-normal">{record.data}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </SiteLayout>
    );
}
