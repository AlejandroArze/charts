// Independent reference implementations (Pine Script semantics) used to verify the numbers
// the app shows. Written from the published formulas, not from Vela/PineTS code.
//   sma: arithmetic mean of the last `n` values.
//   ema: alpha = 2/(n+1), seeded with the SMA of the first n values (as Pine's ta.ema).
//   rma: alpha = 1/n, seeded with the SMA of the first n values (as Pine's ta.rma).
//   rsi: rma of gains / rma of losses (Wilder), Pine's edge cases for zero gains/losses.
export type Series = Array<number | null>;

export function sma(src: readonly number[], n: number): Series {
    const out: Series = new Array(src.length).fill(null);
    let sum = 0;
    for (let i = 0; i < src.length; i++) {
        sum += src[i]!;
        if (i >= n) sum -= src[i - n]!;
        if (i >= n - 1) out[i] = sum / n;
    }
    return out;
}

function smoothed(src: readonly (number | null)[], n: number, alpha: number): Series {
    const out: Series = new Array(src.length).fill(null);
    let prev: number | null = null;
    let seed: number[] = [];
    for (let i = 0; i < src.length; i++) {
        const v = src[i];
        if (v === null || v === undefined) {
            seed = [];
            continue;
        }
        if (prev === null) {
            seed.push(v);
            if (seed.length > n) seed.shift();
            if (seed.length === n) prev = seed.reduce((a, b) => a + b, 0) / n;
        } else {
            prev = alpha * v + (1 - alpha) * prev;
        }
        out[i] = prev;
    }
    return out;
}

export const ema = (src: readonly number[], n: number): Series => smoothed(src, n, 2 / (n + 1));
export const rma = (src: readonly (number | null)[], n: number): Series => smoothed(src, n, 1 / n);

export function rsi(src: readonly number[], n: number): Series {
    const up: Array<number | null> = [null];
    const down: Array<number | null> = [null];
    for (let i = 1; i < src.length; i++) {
        const ch = src[i]! - src[i - 1]!;
        up.push(Math.max(ch, 0));
        down.push(Math.max(-ch, 0));
    }
    const u = rma(up, n);
    const d = rma(down, n);
    return u.map((uv, i) => {
        const dv = d[i];
        if (uv === null || dv === null || dv === undefined) return null;
        if (dv === 0) return 100;
        if (uv === 0) return 0;
        return 100 - 100 / (1 + uv / dv);
    });
}

/** Parse a number formatted for Spanish ("72808,36", "1.234,5", "−3,2"). */
export function parseEs(text: string): number {
    const t = text.replace(/\s/g, '').replace(/−/g, '-');
    const normalized = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
    return Number(normalized);
}
