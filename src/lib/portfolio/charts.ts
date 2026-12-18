/**
 * Chart geometry for the portfolio demos: donut/pie arcs and Gantt bars.
 * Pure functions returning SVG paths and percentages; components only render.
 */

const TAU = Math.PI * 2;

/** Point on a circle; angle in radians, 0 = 12 o'clock, clockwise. */
export function polar(cx: number, cy: number, r: number, angle: number): [number, number] {
    return [cx + r * Math.sin(angle), cy - r * Math.cos(angle)];
}

const f = (n: number) => Number(n.toFixed(3));

/** SVG path of a ring segment (inner = 0 gives a pie slice). Full circles are drawn as two halves. */
export function arcPath(cx: number, cy: number, outer: number, inner: number, start: number, end: number): string {
    if (end - start >= TAU - 1e-6) {
        const mid = start + Math.PI;

        return `${arcPath(cx, cy, outer, inner, start, mid)} ${arcPath(cx, cy, outer, inner, mid, start + TAU)}`;
    }

    const large = end - start > Math.PI ? 1 : 0;
    const [x0, y0] = polar(cx, cy, outer, start);
    const [x1, y1] = polar(cx, cy, outer, end);

    if (inner <= 0) {
        return `M${f(cx)} ${f(cy)} L${f(x0)} ${f(y0)} A${outer} ${outer} 0 ${large} 1 ${f(x1)} ${f(y1)} Z`;
    }

    const [x2, y2] = polar(cx, cy, inner, end);
    const [x3, y3] = polar(cx, cy, inner, start);

    return `M${f(x0)} ${f(y0)} A${outer} ${outer} 0 ${large} 1 ${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${inner} ${inner} 0 ${large} 0 ${f(x3)} ${f(y3)} Z`;
}

export interface DonutSegment {
    label: string;
    value: number;
    /** Share of the total, 0..1. */
    fraction: number;
    path: string;
}

/** Donut segments for positive values, clockwise from 12 o'clock; zero values are dropped. */
export function donutSegments(entries: { label: string; value: number }[], { size = 160, thickness = 28 } = {}): DonutSegment[] {
    const positive = entries.filter((entry) => entry.value > 0);
    const total = positive.reduce((n, entry) => n + entry.value, 0);
    const c = size / 2;
    let angle = 0;

    return positive.map((entry) => {
        const fraction = entry.value / total;
        const start = angle;
        angle += fraction * TAU;

        return { label: entry.label, value: entry.value, fraction, path: arcPath(c, c, c, c - thickness, start, angle) };
    });
}

const DAY = 86_400_000;

export function dayNumber(date: string): number {
    return Math.floor(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY);
}

export function fromDayNumber(day: number): string {
    return new Date(day * DAY).toISOString().slice(0, 10);
}

export interface DateRange {
    start: string;
    end: string;
}

/** Left offset and width (percent of the range) of an inclusive start..end bar. */
export function ganttBar(start: string, end: string, range: DateRange): { left: number; width: number } {
    const from = dayNumber(range.start);
    const span = dayNumber(range.end) - from + 1;
    const s = Math.max(dayNumber(start), from);
    const e = Math.min(dayNumber(end), dayNumber(range.end));

    if (e < s) {
        return { left: 0, width: 0 };
    }

    return { left: ((s - from) / span) * 100, width: ((e - s + 1) / span) * 100 };
}

/** Percent position of a single day (its start) in the range, or null when outside. */
export function ganttMarker(date: string, range: DateRange): number | null {
    const from = dayNumber(range.start);
    const span = dayNumber(range.end) - from + 1;
    const d = dayNumber(date) - from;

    return d < 0 || d >= span ? null : (d / span) * 100;
}

/** Mondays inside the range, for week gridlines. */
export function weeklyTicks(range: DateRange): string[] {
    const ticks: string[] = [];

    for (let d = dayNumber(range.start); d <= dayNumber(range.end); d++) {
        // 1970-01-01 was a Thursday, so day % 7 === 4 is a Monday.
        if (d % 7 === 4) {
            ticks.push(fromDayNumber(d));
        }
    }

    return ticks;
}
