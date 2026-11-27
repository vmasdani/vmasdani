import ToolPage from '@/components/tool-page';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CopyButton } from '@/components/ui/copy-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
    BCRYPT_DEFAULT_COST,
    BCRYPT_MAX_COST,
    BCRYPT_MIN_COST,
    generatePasswordHash,
    HASH_ALGORITHMS,
    hashAll,
    PASSWORD_HASH_ALGORITHMS,
    verifyPasswordHash,
    type HashAlgorithm,
    type PasswordHashAlgorithm,
    type PasswordVerifyResult,
} from '@/lib/hash';
import { CheckCircleIcon, WarningOctagonIcon, XCircleIcon } from '@phosphor-icons/react';
import { FormEvent, useEffect, useState } from 'react';

export default function HashTool() {
    const [input, setInput] = useState('');
    const [hashes, setHashes] = useState<Record<HashAlgorithm, string> | null>(null);
    const [algorithm, setAlgorithm] = useState<PasswordHashAlgorithm>('bcrypt');
    const [cost, setCost] = useState(String(BCRYPT_DEFAULT_COST));
    const [generatePassword, setGeneratePassword] = useState('');
    const [generatedHash, setGeneratedHash] = useState('');
    const [generating, setGenerating] = useState(false);
    const [generateError, setGenerateError] = useState<string | null>(null);
    const [hash, setHash] = useState('');
    const [password, setPassword] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [result, setResult] = useState<PasswordVerifyResult | null>(null);
    const [failure, setFailure] = useState<string | null>(null);

    useEffect(() => {
        if (input === '') {
            setHashes(null);

            return;
        }

        let active = true;

        void hashAll(input).then((result) => {
            if (active) {
                setHashes(result);
            }
        });

        return () => {
            active = false;
        };
    }, [input]);

    const generate = async (event: FormEvent) => {
        event.preventDefault();
        setGenerating(true);
        setGenerateError(null);

        try {
            setGeneratedHash(await generatePasswordHash(generatePassword, algorithm, Number(cost)));
        } catch (error) {
            setGeneratedHash('');
            setGenerateError(error instanceof Error ? error.message : 'Could not generate a hash.');
        } finally {
            setGenerating(false);
        }
    };

    const verify = async (event: FormEvent) => {
        event.preventDefault();
        setVerifying(true);
        setFailure(null);
        setResult(null);

        try {
            setResult(await verifyPasswordHash(password, hash));
        } catch (error) {
            setFailure(error instanceof Error ? error.message : 'Could not verify that hash.');
        } finally {
            setVerifying(false);
        }
    };

    return (
        <ToolPage slug="hash">
            <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-3">
                    <Card>
                        <CardContent className="grid gap-2">
                            <Label htmlFor="hash-input">Text</Label>
                            <Textarea
                                id="hash-input"
                                value={input}
                                spellCheck={false}
                                onChange={(event) => setInput(event.target.value)}
                                placeholder="Type or paste text to hash"
                                className="min-h-32 font-mono"
                            />
                        </CardContent>
                    </Card>

                    {HASH_ALGORITHMS.map((name) => (
                        <Card key={name}>
                            <CardContent className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">{name}</span>
                                    <CopyButton value={hashes?.[name] ?? ''} />
                                </div>
                                <code className="bg-muted/50 block overflow-x-auto rounded-none border p-3 font-mono text-xs break-all">
                                    {hashes?.[name] ?? '—'}
                                </code>
                            </CardContent>
                        </Card>
                    ))}

                    <p className="text-muted-foreground text-xs">
                        SHA hashes are computed in your browser with the Web Crypto API. Nothing is sent anywhere.
                    </p>

                    <form onSubmit={generate}>
                        <Card>
                            <CardContent className="space-y-4">
                                <span className="text-sm font-medium">Password hash</span>

                                <div className="grid gap-2">
                                    <Label htmlFor="generate-algorithm">Algorithm</Label>
                                    <Select value={algorithm} onValueChange={(value) => setAlgorithm(value as PasswordHashAlgorithm)}>
                                        <SelectTrigger id="generate-algorithm" className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {PASSWORD_HASH_ALGORITHMS.map((option) => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {algorithm === 'bcrypt' && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="generate-cost">Cost</Label>
                                        <Input
                                            id="generate-cost"
                                            type="number"
                                            min={BCRYPT_MIN_COST}
                                            max={BCRYPT_MAX_COST}
                                            value={cost}
                                            onChange={(event) => setCost(event.target.value)}
                                            className="w-24"
                                        />
                                    </div>
                                )}

                                <div className="grid gap-2">
                                    <Label htmlFor="generate-password">Password</Label>
                                    <Input
                                        id="generate-password"
                                        type="password"
                                        autoComplete="off"
                                        value={generatePassword}
                                        onChange={(event) => setGeneratePassword(event.target.value)}
                                        placeholder="Password to hash"
                                        required
                                    />
                                </div>

                                <Button type="submit" disabled={generating || generatePassword === ''}>
                                    {generating ? 'Generating...' : 'Generate hash'}
                                </Button>

                                {generateError && (
                                    <Alert variant="destructive">
                                        <WarningOctagonIcon />
                                        <AlertTitle>Could not generate</AlertTitle>
                                        <AlertDescription>{generateError}</AlertDescription>
                                    </Alert>
                                )}

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-muted-foreground text-xs">Generated hash</span>
                                        <CopyButton value={generatedHash} />
                                    </div>
                                    <code className="bg-muted/50 block overflow-x-auto rounded-none border p-3 font-mono text-xs break-all">
                                        {generatedHash || '—'}
                                    </code>
                                </div>

                                <p className="text-muted-foreground text-xs">
                                    Generated in your browser with WebAssembly (hash-wasm) and a fresh random salt on every call. Defaults match
                                    PHP&apos;s password_hash. The password never leaves this page.
                                </p>
                            </CardContent>
                        </Card>
                    </form>
                </div>

                <form onSubmit={verify} className="space-y-3">
                    <Card>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="verify-hash">Hash</Label>
                                <Textarea
                                    id="verify-hash"
                                    value={hash}
                                    spellCheck={false}
                                    onChange={(event) => setHash(event.target.value)}
                                    placeholder="$2y$10$..."
                                    className="min-h-24 font-mono"
                                    required
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="verify-password">Password</Label>
                                <Input
                                    id="verify-password"
                                    type="password"
                                    autoComplete="off"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    placeholder="Candidate password"
                                    required
                                />
                            </div>

                            <Button type="submit" disabled={verifying}>
                                {verifying ? 'Verifying...' : 'Verify'}
                            </Button>
                        </CardContent>
                    </Card>

                    {failure && (
                        <Alert variant="destructive">
                            <WarningOctagonIcon />
                            <AlertTitle>Could not verify</AlertTitle>
                            <AlertDescription>{failure}</AlertDescription>
                        </Alert>
                    )}

                    {result && (
                        <Alert variant={result.matches ? 'success' : 'destructive'}>
                            {result.matches ? <CheckCircleIcon /> : <XCircleIcon />}
                            <AlertTitle>{result.matches ? 'Match' : 'No match'}</AlertTitle>
                            <AlertDescription className="flex flex-wrap items-center gap-2">
                                <span>{result.matches ? 'The password matches this hash.' : 'The password does not match this hash.'}</span>
                                <Badge variant="outline">{result.detected}</Badge>
                            </AlertDescription>
                        </Alert>
                    )}

                    <p className="text-muted-foreground text-xs">
                        Verification runs in your browser. The algorithm (bcrypt $2a$/$2b$/$2y$, Argon2i/id/d) is detected from the hash prefix, and
                        neither the hash nor the password leaves this page.
                    </p>
                </form>
            </div>
        </ToolPage>
    );
}
