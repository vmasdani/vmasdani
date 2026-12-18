import { arcPath, dayNumber, donutSegments, fromDayNumber, ganttBar, ganttMarker, polar, weeklyTicks } from '#lib/portfolio/charts.ts';
import { describe, expect, it } from 'vitest';

describe('donut geometry', () => {
    it('places angles clockwise from 12 o’clock', () => {
        const [x, y] = polar(50, 50, 10, Math.PI / 2);

        expect(x).toBeCloseTo(60);
        expect(y).toBeCloseTo(50);
    });

    it('draws ring segments, pie slices and full circles', () => {
        expect(arcPath(50, 50, 50, 30, 0, Math.PI / 2)).toBe('M50 0 A50 50 0 0 1 100 50 L80 50 A30 30 0 0 0 50 20 Z');
        expect(arcPath(50, 50, 50, 0, 0, Math.PI / 2)).toBe('M50 50 L50 0 A50 50 0 0 1 100 50 Z');
        expect(arcPath(50, 50, 50, 30, 0, Math.PI * 2).match(/M/g)).toHaveLength(2);
    });

    it('splits values into fractions and drops zeros', () => {
        const segments = donutSegments([
            { label: 'a', value: 3 },
            { label: 'b', value: 0 },
            { label: 'c', value: 1 },
        ]);

        expect(segments.map((s) => [s.label, s.fraction])).toEqual([
            ['a', 0.75],
            ['c', 0.25],
        ]);
        expect(donutSegments([{ label: 'x', value: 5 }])[0].path.match(/M/g)).toHaveLength(2);
    });
});

describe('gantt geometry', () => {
    const range = { start: '2026-12-01', end: '2026-12-10' };

    it('converts dates to day numbers and back', () => {
        expect(fromDayNumber(dayNumber('2026-12-18'))).toBe('2026-12-18');
        expect(dayNumber('2026-12-02') - dayNumber('2026-12-01')).toBe(1);
    });

    it('positions inclusive bars and clips them to the range', () => {
        expect(ganttBar('2026-12-01', '2026-12-10', range)).toEqual({ left: 0, width: 100 });
        expect(ganttBar('2026-12-03', '2026-12-04', range)).toEqual({ left: 20, width: 20 });
        expect(ganttBar('2026-11-20', '2026-12-01', range)).toEqual({ left: 0, width: 10 });
        expect(ganttBar('2027-01-01', '2027-01-02', range)).toEqual({ left: 0, width: 0 });
    });

    it('places markers and Monday ticks', () => {
        expect(ganttMarker('2026-12-06', range)).toBe(50);
        expect(ganttMarker('2026-12-11', range)).toBeNull();
        expect(weeklyTicks(range)).toEqual(['2026-12-07']);
    });
});
