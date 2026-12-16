// The 3-day timeframe ("3D"). None of Vela 0.11.3's bundled providers (Binance, Coinbase,
// Hyperliquid) maps it — they answer "timeframe 3D is not supported and cannot be aggregated"
// and the chart stays empty — so this wrapper builds it from the provider's own daily bars,
// using only the public DataProvider interface (getBars / subscribe / info).
//
// Alignment: Binance's native 3d candles open at epoch + 1 day + k·3 days (checked against
// GET /api/v3/klines?interval=3d: every open time ≡ 1 day mod 3 days). The same buckets are used
// for every provider, so 3D candles line up across exchanges.
import type { BarRange, DataProvider, OHLCV, ProviderInfo } from '@luxalgo/vela';

type Unsubscribe = () => void;

const DAY = 86_400_000;
const SPAN = 3 * DAY;
const OFFSET = DAY;

export const bucketOf = (time: number): number => Math.floor((time - OFFSET) / SPAN) * SPAN + OFFSET;
const isThreeDay = (tf: string): boolean => /^3d$/i.test(tf.trim());

/** Merge ascending daily bars into 3-day bars. */
export function aggregateThreeDay(daily: readonly OHLCV[]): OHLCV[] {
    const out: OHLCV[] = [];
    for (const b of daily) {
        const key = bucketOf(b.time);
        const cur = out[out.length - 1];
        if (cur && cur.time === key) {
            cur.high = Math.max(cur.high, b.high);
            cur.low = Math.min(cur.low, b.low);
            cur.close = b.close;
            cur.volume = (cur.volume ?? 0) + (b.volume ?? 0);
        } else {
            out.push({ time: key, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume ?? 0 });
        }
    }
    return out;
}

async function threeDayBars(p: DataProvider, ticker: string, range: BarRange): Promise<OHLCV[]> {
    const daily = await p.getBars(ticker, 'D', {
        ...range,
        from: range.from !== undefined ? bucketOf(range.from) : undefined,
        limit: range.limit !== undefined ? range.limit * 3 + 3 : undefined,
    });
    const sorted = [...daily].sort((a, b) => a.time - b.time);
    let bars = aggregateThreeDay(sorted);
    // A first bucket that starts mid-way is incomplete (the request began inside it): drop it.
    if (bars.length > 1 && sorted[0] && sorted[0].time !== bucketOf(sorted[0].time)) bars = bars.slice(1);
    return range.limit !== undefined && bars.length > range.limit ? bars.slice(-range.limit) : bars;
}

function subscribeThreeDay(p: DataProvider, ticker: string, onBar: (bar: OHLCV) => void, opts?: { session?: string }): Unsubscribe {
    let closedDays: OHLCV[] = []; // finished daily bars of the current 3-day bucket
    let live: OHLCV | null = null;
    let seeded = false;
    let stopped = false;
    const emit = (): void => {
        if (!live || stopped) return;
        const key = bucketOf(live.time);
        const days = closedDays.filter((d) => bucketOf(d.time) === key && d.time < live!.time);
        const [bar] = aggregateThreeDay([...days, live]);
        if (bar) onBar(bar);
    };
    const onDaily = (bar: OHLCV): void => {
        if (live && bar.time > live.time) closedDays.push(live);
        live = bar;
        closedDays = closedDays.filter((d) => bucketOf(d.time) === bucketOf(bar.time));
        if (seeded) emit();
    };
    const unsubscribe = p.subscribe?.(ticker, 'D', onDaily, opts);
    p.getBars(ticker, 'D', { limit: 4 })
        .then((recent) => {
            for (const d of recent) {
                const ref = live?.time ?? recent[recent.length - 1]!.time;
                if (d.time < ref && !closedDays.some((c) => c.time === d.time)) closedDays.push(d);
            }
            closedDays.sort((a, b) => a.time - b.time);
        })
        .catch(() => undefined)
        .finally(() => {
            seeded = true;
            emit();
        });
    return () => {
        stopped = true;
        unsubscribe?.();
    };
}

/** Wrap a provider so it also serves "3D". Every other call goes to the provider untouched. */
export function withThreeDay<T extends DataProvider>(provider: T): T {
    return new Proxy(provider, {
        get(target, prop, receiver) {
            if (prop === 'info' && typeof target.info === 'function') {
                return (): ProviderInfo => {
                    const info = target.info!();
                    const tfs = info.supportedTimeframes ?? [];
                    return tfs.includes('3D') ? info : { ...info, supportedTimeframes: [...tfs, '3D'] };
                };
            }
            if (prop === 'getBars') {
                return (ticker: string, tf: string, range: BarRange): Promise<OHLCV[]> =>
                    isThreeDay(tf) ? threeDayBars(target, ticker, range) : target.getBars(ticker, tf, range);
            }
            if (prop === 'getBarsProgressive' && typeof target.getBarsProgressive === 'function') {
                return async (ticker: string, tf: string, range: BarRange, onBatch: (bars: OHLCV[]) => void, opts?: { signal?: AbortSignal }): Promise<OHLCV[]> => {
                    if (!isThreeDay(tf)) return target.getBarsProgressive!(ticker, tf, range, onBatch, opts);
                    const bars = await threeDayBars(target, ticker, range);
                    onBatch(bars);
                    return bars;
                };
            }
            if (prop === 'subscribe' && typeof target.subscribe === 'function') {
                return (ticker: string, tf: string, onBar: (bar: OHLCV) => void, opts?: { session?: string }): Unsubscribe =>
                    isThreeDay(tf) ? subscribeThreeDay(target, ticker, onBar, opts) : target.subscribe!(ticker, tf, onBar, opts);
            }
            const value = Reflect.get(target, prop, receiver);
            return typeof value === 'function' ? value.bind(target) : value;
        },
    });
}
