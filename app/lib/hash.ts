/**
 * Hashing via the Web Crypto SubtleCrypto API. Only the SHA family is
 * exposed because those are the algorithms browsers implement natively;
 * MD5 is deliberately omitted (broken and not available in SubtleCrypto).
 */

export type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

export const HASH_ALGORITHMS: HashAlgorithm[] = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];

export function toHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
}

export async function hashText(text: string, algorithm: HashAlgorithm): Promise<string> {
    const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text));

    return toHex(digest);
}

export async function hashAll(text: string): Promise<Record<HashAlgorithm, string>> {
    const entries = await Promise.all(HASH_ALGORITHMS.map(async (algorithm) => [algorithm, await hashText(text, algorithm)] as const));

    return Object.fromEntries(entries) as Record<HashAlgorithm, string>;
}

/**
 * Password hashing (bcrypt / Argon2) runs in the browser via hash-wasm, so the
 * password never leaves the page. These helpers are pure so they can be unit
 * tested; the page dynamically imports hash-wasm for the actual work.
 */

export type PasswordHashAlgorithm = 'bcrypt' | 'argon2i' | 'argon2id' | 'argon2d';

export const PASSWORD_HASH_ALGORITHMS: { value: PasswordHashAlgorithm; label: string }[] = [
    { value: 'bcrypt', label: 'bcrypt' },
    { value: 'argon2id', label: 'Argon2id' },
    { value: 'argon2i', label: 'Argon2i' },
    { value: 'argon2d', label: 'Argon2d' },
];

/** PHP password_hash() defaults, so generated hashes look like what PHP would produce. */
export const BCRYPT_DEFAULT_COST = 10;
export const BCRYPT_MIN_COST = 4;
export const BCRYPT_MAX_COST = 15;
export const BCRYPT_MAX_PASSWORD_BYTES = 72;

export const ARGON2_DEFAULTS = {
    memoryKiB: 65536,
    iterations: 4,
    parallelism: 1,
    hashLength: 32,
    saltLength: 16,
};

/** Identify a bcrypt or Argon2 hash from its modular-crypt prefix, or null when unknown. */
export function detectPasswordHash(hash: string): PasswordHashAlgorithm | null {
    const value = hash.trim();

    if (/^\$2[abxy]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value)) {
        return 'bcrypt';
    }

    const argon = value.match(/^\$(argon2(?:id|i|d))\$(?:v=\d+\$)?m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/);

    return argon ? (argon[1] as PasswordHashAlgorithm) : null;
}

/** PHP writes bcrypt as $2y$; normalise the variant marker to the canonical $2b$ before verifying. */
export function normalizeBcryptHash(hash: string): string {
    return hash.trim().replace(/^\$2[axy]\$/, '$2b$');
}

/** Validate bcrypt inputs; returns an error message or null when they are usable. */
export function bcryptInputError(password: string, cost: number): string | null {
    if (!Number.isInteger(cost) || cost < BCRYPT_MIN_COST || cost > BCRYPT_MAX_COST) {
        return `Cost must be a whole number between ${BCRYPT_MIN_COST} and ${BCRYPT_MAX_COST}.`;
    }

    if (new TextEncoder().encode(password).length > BCRYPT_MAX_PASSWORD_BYTES) {
        return `bcrypt only uses the first ${BCRYPT_MAX_PASSWORD_BYTES} bytes of a password. Use a shorter password or Argon2.`;
    }

    return null;
}

/** Cryptographically random salt bytes. */
export function randomSalt(length: number): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(length));
}

export async function generatePasswordHash(password: string, algorithm: PasswordHashAlgorithm, bcryptCost = BCRYPT_DEFAULT_COST): Promise<string> {
    const wasm = await import('hash-wasm');

    if (algorithm === 'bcrypt') {
        const error = bcryptInputError(password, bcryptCost);

        if (error) {
            throw new Error(error);
        }

        return wasm.bcrypt({ password, salt: randomSalt(16), costFactor: bcryptCost, outputType: 'encoded' });
    }

    const options = {
        password,
        salt: randomSalt(ARGON2_DEFAULTS.saltLength),
        parallelism: ARGON2_DEFAULTS.parallelism,
        iterations: ARGON2_DEFAULTS.iterations,
        memorySize: ARGON2_DEFAULTS.memoryKiB,
        hashLength: ARGON2_DEFAULTS.hashLength,
        outputType: 'encoded' as const,
    };

    return { argon2i: wasm.argon2i, argon2id: wasm.argon2id, argon2d: wasm.argon2d }[algorithm](options);
}

export interface PasswordVerifyResult {
    matches: boolean;
    detected: PasswordHashAlgorithm;
}

/** Verify a candidate against a bcrypt/Argon2 hash. Throws when the hash format is not recognised. */
export async function verifyPasswordHash(password: string, hash: string): Promise<PasswordVerifyResult> {
    const detected = detectPasswordHash(hash);

    if (detected === null) {
        throw new Error('That does not look like a valid bcrypt or Argon2 hash.');
    }

    const wasm = await import('hash-wasm');
    const matches =
        detected === 'bcrypt'
            ? await wasm.bcryptVerify({ password, hash: normalizeBcryptHash(hash) })
            : await wasm.argon2Verify({ password, hash: hash.trim() });

    return { matches, detected };
}
