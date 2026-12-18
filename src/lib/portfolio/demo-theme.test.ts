import { isDemoPath, parseDemoAppearance } from '#lib/portfolio/demo-theme.ts';
import { describe, expect, it } from 'vitest';

describe('demo theme', () => {
    it('defaults to dark', () => {
        expect(parseDemoAppearance(null)).toBe('dark');
        expect(parseDemoAppearance('garbage')).toBe('dark');
        expect(parseDemoAppearance('light')).toBe('light');
    });

    it('recognises demo routes only', () => {
        expect(isDemoPath('/portfolio/erp')).toBe(true);
        expect(isDemoPath('/portfolio/pos/')).toBe(true);
        expect(isDemoPath('/portfolio/erp/inventory')).toBe(true);
        expect(isDemoPath('/portfolio')).toBe(false);
        expect(isDemoPath('/tools/uuid')).toBe(false);
    });
});
