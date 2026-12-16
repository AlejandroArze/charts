// Progressive history: when the user scrolls back to the oldest loaded bar, load a deeper history
// (double the depth, up to MAX_BARS) keeping the current view, like TradingView's scroll-back.
// Vela itself loads a fixed depth (`bars`, also editable in the chart settings) and backfills deep
// requests in chunks; this only asks for more depth through the public `chart.setMarket({ bars })`.
// It stops when the exchange has no older data (`history:complete` reason 'genesis').
import type { Vela } from '@luxalgo/vela';
import { registerWidgetAttachment, type WidgetContext } from '@luxalgo/vela/plugin';

const MAX_BARS = 20_000;

export function registerHistoryAutoload(): void {
    registerWidgetAttachment({
        id: 'oc.history',
        mount(ctx: WidgetContext) {
            let chart: Vela | null = null;
            let offs: Array<() => void> = [];
            let oldest: number | null = null;
            let reason: 'depth' | 'genesis' | 'aborted' | null = null;
            let busy = false;
            let timer = 0;

            const check = (range: { from: number; to: number }): void => {
                if (!chart || busy || oldest === null || reason !== 'depth' || range.from > oldest) return;
                const depth = chart.market.bars ?? 0;
                if (!depth || depth >= MAX_BARS) return;
                const next = Math.min(MAX_BARS, depth * 2);
                busy = true;
                ctx.toast(`Cargando más historial (${next.toLocaleString('es')} velas)…`, 'info');
                void chart
                    .setMarket({ bars: next, visibleRange: { from: range.from, to: range.to } })
                    .catch(() => undefined)
                    .finally(() => {
                        busy = false;
                    });
            };

            const bind = (): void => {
                if (chart === ctx.chart) return;
                for (const off of offs) off();
                chart = ctx.chart;
                oldest = null;
                reason = null;
                busy = false;
                offs = [
                    chart.on('load:start', () => {
                        reason = null;
                    }),
                    chart.on('history:complete', (e) => {
                        oldest = e.oldestTime;
                        reason = e.reason;
                    }),
                    chart.on('viewport:changed', (r) => {
                        window.clearTimeout(timer);
                        timer = window.setTimeout(() => check(r), 350);
                    }),
                ];
            };

            const rebind = window.setInterval(bind, 1000);
            bind();
            return () => {
                window.clearInterval(rebind);
                window.clearTimeout(timer);
                for (const off of offs) off();
            };
        },
    });
}
