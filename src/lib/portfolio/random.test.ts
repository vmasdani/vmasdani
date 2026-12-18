import { mulberry32, pick, randomInt, sequenceId } from '#lib/portfolio/random.ts';
import { describe, expect, it } from 'vitest';

describe('random', () => {
    it('is deterministic per seed and stays in [0, 1)', () => {
        const a = mulberry32(42);
        const b = mulberry32(42);
        const values = Array.from({ length: 100 }, () => a());

        expect(values).toEqual(Array.from({ length: 100 }, () => b()));
        expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
    });

    it('draws integers and picks inside bounds', () => {
        const rng = mulberry32(1);

        for (let i = 0; i < 200; i++) {
            const n = randomInt(rng, 3, 5);
            expect(n).toBeGreaterThanOrEqual(3);
            expect(n).toBeLessThanOrEqual(5);
            expect(['a', 'b']).toContain(pick(rng, ['a', 'b']));
        }
    });

    it('pads sequence ids', () => {
        expect(sequenceId('PO', 7)).toBe('PO-0007');
        expect(sequenceId('INV', 12345, 3)).toBe('INV-12345');
    });
});
