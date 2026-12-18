/**
 * Money helpers shared by the portfolio demos. Amounts are whole rupiah
 * (integers), so totals never drift the way floating-point cents do.
 */

/** Group digits with dots, Indonesian style: 1234567 -> "1.234.567". */
export function groupDigits(value: number): string {
    const sign = value < 0 ? '-' : '';
    const digits = Math.round(Math.abs(value)).toString();

    return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** "Rp 12.500" (deterministic, does not depend on the runtime's ICU data). */
export function formatRupiah(value: number): string {
    return value < 0 ? `-Rp ${groupDigits(-value)}` : `Rp ${groupDigits(value)}`;
}

/** Short form for dashboards: 1_250_000 -> "Rp 1,3 jt", 2_400_000_000 -> "Rp 2,4 M". */
export function formatRupiahShort(value: number): string {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    const scaled = (n: number, unit: string) => `${sign}Rp ${n.toFixed(1).replace('.', ',').replace(/,0$/, '')} ${unit}`;

    if (abs >= 1_000_000_000) {
        return scaled(abs / 1_000_000_000, 'M');
    }

    if (abs >= 1_000_000) {
        return scaled(abs / 1_000_000, 'jt');
    }

    if (abs >= 1_000) {
        return scaled(abs / 1_000, 'rb');
    }

    return formatRupiah(value);
}

/** Percentage of an amount, rounded to whole rupiah. */
export function percentOf(amount: number, percent: number): number {
    return Math.round((amount * percent) / 100);
}
