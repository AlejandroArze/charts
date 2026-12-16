// Number formatting for values the price axis cannot hold.
//
// Vela's price axis is a fixed 64 px column. A value such as a global M2 sum (≈1.2e14) prints
// as "123961921000000,00" there and gets cut off. Large values therefore read in the same
// compact Spanish form as the volume axis ("123,96 B" = billones, "42,7 mil M" = miles de
// millones) on the axis and its labels, and in full with thousands separators in the legend
// and the data window. Everything else keeps Vela's own formatting (`ctx.fallback()`).
import type { VelaFormatters } from '@luxalgo/vela';

/** Surfaces drawn inside the price-axis column. */
const AXIS_SURFACES = new Set(['priceAxis', 'crosshair', 'lastPrice']);
/** Below this magnitude nothing changes (prices, oscillators, small volumes). */
const COMPACT_FROM = 1e6;
/** Characters that fit in the axis column at its font size. */
const AXIS_CHARS = 9;

const compactEs = new Intl.NumberFormat('es', { notation: 'compact', compactDisplay: 'short', maximumFractionDigits: 2 });
const grouped = new Map<number, Intl.NumberFormat>();
function fullEs(value: number, decimals: number): string {
    const d = Math.max(0, Math.min(8, Math.round(decimals)));
    let nf = grouped.get(d);
    if (!nf) {
        nf = new Intl.NumberFormat('es', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
        grouped.set(d, nf);
    }
    return nf.format(value);
}

export const APP_FORMATTERS: Partial<VelaFormatters> = {
    price(value, ctx) {
        const text = ctx.fallback();
        if (ctx.mode !== 'price' || !Number.isFinite(value) || Math.abs(value) < COMPACT_FROM) return text;
        if (AXIS_SURFACES.has(ctx.surface)) return text.length > AXIS_CHARS ? compactEs.format(value) : text;
        return fullEs(value, ctx.decimals);
    },
};
