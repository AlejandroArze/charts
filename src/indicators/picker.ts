// Indicator picker that replaces the shell's «Indicadores» button (topbar slot override):
// categories, favorites, search by name or acronym, presets of the native moving-average
// (WMA, HMA, VWMA, DEMA, TEMA, ALMA, KAMA…), «Mis indicadores» and what is on the chart.
import type { InputValue, NativeIndicatorInfo } from '@luxalgo/vela';
import { registerWidgetAction, type WidgetContext } from '@luxalgo/vela/plugin';
import { Dialog } from '@luxalgo/vela/ui';
import { load, save } from '../app/storage';
import { btn, h, icon } from '../app/ui';
import { editor } from '../pine/editor';
import * as lib from '../pine/library';
import { addLibraryScript } from '../pine/library-panel';
import { LANGUAGE_LABEL, parseMeta } from '../pine/scripts';

type Entry =
    | { key: string; kind: 'native'; type: string; title: string; category: string; words: string; inputs?: Record<string, InputValue> }
    | { key: string; kind: 'script'; id: string; title: string; category: string; words: string; example: boolean };

const CATEGORY_OF: Record<string, string> = {};
const put = (cat: string, types: string[]): void => types.forEach((t) => (CATEGORY_OF[t] = cat));
put('Medias móviles', ['sma', 'ema', 'moving-average', 'rma', 'zlema', 'vidya', 'lsma', 'ma-cross', 'ema-cross', 'ma-with-ema-cross', 'moving-average-double', 'moving-average-triple', 'moving-average-multiple', 'guppy-multiple-moving-average']);
put('Tendencia', ['supertrend', 'ichimoku-cloud', 'parabolic-sar', 'average-directional-index', 'aroon', 'vortex-indicator', 'trend-strength-index', 'chop-zone', 'williams-alligator', 'gator-oscillator', 'chandelier-exit', 'chande-kroll-stop', 'zigzag', 'linear-regression-slope', 'choppiness-index']);
put('Momentum', ['rsi', 'stochastic', 'stochastic-rsi', 'macd', 'ppo', 'awesome-oscillator', 'accelerator-oscillator', 'commodity-channel-index', 'williams-percent-r', 'chande-momentum-oscillator', 'connors-rsi', 'fisher-transform', 'trix', 'true-strength-index', 'smi-ergodic', 'schaff-trend-cycle', 'know-sure-thing', 'coppock-curve', 'detrended-price-oscillator', 'rate-of-change', 'momentum', 'ultimate-oscillator', 'relative-vigor-index', 'balance-of-power', 'elder-ray', 'ttm-squeeze', 'accumulative-swing-index', 'rank-correlation-index']);
put('Volatilidad', ['average-true-range', 'historical-volatility', 'volatility-close-to-close', 'volatility-ohlc', 'volatility-zero-trend', 'chaikin-volatility', 'mass-index', 'standard-deviation', 'standard-error', 'ulcer-index', 'relative-volatility-index', 'volatility-index', 'bandwidth', 'percent-b']);
put('Bandas y canales', ['bollinger-bands', 'keltner-channels', 'donchian-channels', 'moving-average-channel', 'standard-error-bands', 'ma-envelope']);
put('Volumen', ['volume', 'vpvr', 'vwap', 'on-balance-volume', 'net-volume', 'accumulation-distribution', 'chaikin-money-flow', 'chaikin-oscillator', 'ease-of-movement', 'force-index', 'klinger-oscillator', 'money-flow-index', 'negative-volume-index', 'positive-volume-index', 'price-volume-trend', 'volume-oscillator', 'pvo', 'volume-flow-indicator', 'intraday-intensity']);

const ACRONYMS: Record<string, string> = {
    sma: 'SMA MA simple', ema: 'EMA exponencial', rma: 'RMA SMMA Wilder', 'moving-average': 'MA media móvil WMA HMA VWMA DEMA TEMA ALMA KAMA LSMA',
    'average-true-range': 'ATR', 'commodity-channel-index': 'CCI', 'williams-percent-r': 'Williams %R WPR', 'on-balance-volume': 'OBV',
    'money-flow-index': 'MFI', 'accumulation-distribution': 'A/D AD acumulación', 'chaikin-money-flow': 'CMF', 'parabolic-sar': 'PSAR SAR',
    'average-directional-index': 'ADX DMI +DI -DI direccional', 'ichimoku-cloud': 'Ichimoku nube', vwap: 'VWAP', 'rate-of-change': 'ROC',
    'ultimate-oscillator': 'UO', 'awesome-oscillator': 'AO', 'stochastic-rsi': 'StochRSI Stoch RSI', stochastic: 'Stoch estocástico', trix: 'TRIX',
    'keltner-channels': 'KC Keltner', 'donchian-channels': 'DC Donchian', 'bollinger-bands': 'BB Bollinger', bandwidth: 'BBW ancho Bollinger',
    'historical-volatility': 'HV', 'standard-deviation': 'StdDev desviación', vpvr: 'VRVP Volume Profile perfil de volumen', 'pivot-points': 'Pivots pivotes',
    momentum: 'MOM', rsi: 'RSI', macd: 'MACD', supertrend: 'SuperTrend', aroon: 'Aroon', 'percent-b': '%B', volume: 'Volumen Vol',
};

/** Presets of the native `moving-average` (its `maType` input) and other aliases. */
const ALIASES: Array<{ key: string; type: string; title: string; category: string; words: string; inputs?: Record<string, InputValue> }> = [
    ...['WMA', 'HMA', 'VWMA', 'DEMA', 'TEMA', 'ALMA', 'KAMA', 'LSMA', 'McGinley'].map((ma) => ({
        key: `a:${ma}`,
        type: 'moving-average',
        title: `${ma} · Media móvil (${ma})`,
        category: 'Medias móviles',
        words: `${ma} media móvil moving average`,
        inputs: { maType: ma },
    })),
    { key: 'a:DMI', type: 'average-directional-index', title: 'DMI · Índice de movimiento direccional (+DI/−DI/ADX)', category: 'Tendencia', words: 'DMI directional movement +DI -DI ADX' },
];

const CATEGORIES = ['Favoritos', 'Todos', 'Medias móviles', 'Tendencia', 'Momentum', 'Volatilidad', 'Bandas y canales', 'Volumen', 'Otros', 'Mis indicadores', 'Ejemplos', 'En el gráfico'];

const favorites = (): Set<string> => new Set(load<string[]>('indicatorFavorites', ['n:rsi', 'n:macd', 'n:ema', 'n:bollinger-bands', 'n:volume', 'n:vwap']));

let nativeCache: NativeIndicatorInfo[] | null = null;

async function entries(ctx: WidgetContext): Promise<Entry[]> {
    nativeCache ??= (await ctx.chart.availableNativeIndicators()).filter((n) => n.supported !== false);
    const out: Entry[] = nativeCache.map((n) => ({
        key: `n:${n.type}`,
        kind: 'native',
        type: n.type,
        title: n.title,
        category: CATEGORY_OF[n.type] ?? 'Otros',
        words: `${n.title} ${n.type.replace(/-/g, ' ')} ${ACRONYMS[n.type] ?? ''}`.toLowerCase(),
    }));
    for (const a of ALIASES) out.push({ ...a, kind: 'native', words: `${a.title} ${a.words}`.toLowerCase() });
    for (const s of lib.scripts()) {
        out.push({ key: `s:${s.id}`, kind: 'script', id: s.id, title: s.name, category: s.category, example: !!s.exampleKey, words: `${s.name} ${s.description} ${s.category} ${LANGUAGE_LABEL[s.language]}`.toLowerCase() });
    }
    return out;
}

let open: Dialog | null = null;

export async function openIndicatorPicker(ctx: WidgetContext): Promise<void> {
    if (open) {
        open.show();
        return;
    }
    const all = await entries(ctx);
    let category = 'Todos';
    let query = '';
    const favs = favorites();

    const search = h('input.oc-input.oc-picker-search', { type: 'search', placeholder: 'Buscar indicador: RSI, MACD, Bollinger, WMA, VWAP…', 'aria-label': 'Buscar indicadores', 'data-testid': 'picker-search' });
    const cats = h('div.oc-picker-cats', { role: 'tablist' });
    const list = h('div.oc-picker-list', { 'data-testid': 'picker-list' });
    const body = h('div.oc-picker', {}, search, h('div.oc-picker-main', {}, cats, list));

    const paintCats = (): void => {
        cats.replaceChildren();
        for (const c of CATEGORIES) {
            const count = c === 'En el gráfico' ? ctx.chart.indicators().length : null;
            const b = h('button.oc-picker-cat', { type: 'button', role: 'tab', 'aria-selected': c === category ? 'true' : 'false', 'data-cat': c }, c === 'Favoritos' ? icon('oc-star-fill') : null, h('span', { text: c }), count !== null ? h('span.oc-badge', { text: String(count) }) : null);
            b.onclick = () => {
                category = c;
                paint();
            };
            cats.append(b);
        }
    };

    const visible = (e: Entry): boolean => {
        if (query) return query.split(/\s+/).every((w) => e.words.includes(w) || e.title.toLowerCase().includes(w));
        switch (category) {
            case 'Favoritos':
                return favs.has(e.key);
            case 'Todos':
                return e.kind === 'native';
            case 'Mis indicadores':
                return e.kind === 'script' && !e.example;
            case 'Ejemplos':
                return e.kind === 'script' && e.example;
            default:
                return e.kind === 'native' && e.category === category;
        }
    };

    const paintOnChart = (): void => {
        const handles = ctx.chart.indicators();
        if (!handles.length) list.append(h('div.oc-empty', { text: 'No hay indicadores en el gráfico.' }));
        for (const ind of handles) {
            const title = ind.source ? parseMeta(ind.source).title : ind.title;
            const row = h(
                'div.oc-picker-row.oc-static',
                {},
                h('span.oc-picker-title', { text: title }),
                h('span.oc-muted', { text: ind.nativeType ? 'integrado' : LANGUAGE_LABEL[(ind.language as 'pine') ?? 'pine'] ?? ind.language ?? '' }),
                btn(ind.visible ? 'Ocultar' : 'Mostrar', { icon: ind.visible ? 'oc-eye' : 'oc-eye-off', onClick: () => {
                    ind.setVisible(!ind.visible);
                    ctx.stateChanged();
                    paint();
                } }),
                ind.source ? btn('Editar código', { icon: 'oc-code', onClick: () => {
                    void editor()?.openIndicator(ind);
                    dlg.hide();
                } }) : null,
                btn('Eliminar del gráfico', { icon: 'oc-trash', onClick: () => {
                    ind.remove();
                    ctx.stateChanged();
                    paint();
                } }),
            );
            list.append(row);
        }
    };

    const paint = (): void => {
        paintCats();
        list.replaceChildren();
        if (!query && category === 'En el gráfico') return paintOnChart();
        const items = all.filter(visible);
        if (!items.length) {
            list.append(h('div.oc-empty', { text: category === 'Favoritos' && !query ? 'Marca indicadores con ★ para verlos aquí.' : 'Sin resultados.' }));
            return;
        }
        for (const e of items) {
            const fav = favs.has(e.key);
            const star = btn(fav ? 'Quitar de favoritos' : 'Agregar a favoritos', { icon: fav ? 'oc-star-fill' : 'oc-star', cls: 'oc-star' + (fav ? ' on' : '') });
            star.onclick = (ev) => {
                ev.stopPropagation();
                if (favs.has(e.key)) favs.delete(e.key);
                else favs.add(e.key);
                save('indicatorFavorites', [...favs]);
                paint();
            };
            const row = h(
                'div.oc-picker-row',
                { role: 'button', tabindex: 0, 'data-testid': 'picker-row', 'data-key': e.key, title: 'Agregar al gráfico' },
                star,
                h('span.oc-picker-title', { text: e.title }),
                h('span.oc-muted', { text: e.kind === 'native' ? e.category : `${e.example ? 'Ejemplo' : 'Mi indicador'} · ${e.category}` }),
            );
            const add = async (): Promise<void> => {
                if (e.kind === 'native') {
                    ctx.addNativeIndicator(e.type, { inputs: e.inputs, presetDefault: true });
                    ctx.toast(`Agregado: ${e.title}`, 'success');
                } else {
                    await addLibraryScript(ctx, e.id);
                }
                paintCats();
            };
            row.onclick = () => void add();
            row.onkeydown = (ev) => {
                if (ev.key === 'Enter') void add();
            };
            list.append(row);
        }
    };

    search.addEventListener('input', () => {
        query = search.value.trim().toLowerCase();
        paint();
    });

    const dlg: Dialog = new Dialog({
        title: 'Indicadores',
        content: body,
        host: ctx.host,
        className: 'oc-picker-dialog',
        closeOnBackdrop: true,
        onOpenChange: (o) => {
            if (!o) {
                open = null;
                setTimeout(() => dlg.destroy(), 300);
            }
        },
    });
    open = dlg;
    paint();
    dlg.show();
    setTimeout(() => search.focus(), 60);
    // Library changes (a script saved meanwhile) refresh the script entries next time.
    const off = lib.libraryChanged.on(() => {
        off();
        open?.hide();
    });
}

export function registerIndicatorPicker(): void {
    registerWidgetAction({
        id: 'indicators',
        target: 'topbar',
        align: 'left',
        icon: 'oc-indicators',
        label: 'Indicadores',
        run: (ctx) => void openIndicatorPicker(ctx),
    });
}
