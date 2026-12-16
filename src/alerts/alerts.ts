// Price alerts (crossing / above / below a level) evaluated locally on the live quotes, with
// desktop notifications, a sound and an in-app log; indicator alerts (alertcondition/alert)
// raised by the chart's scripts are forwarded to the same notifications. Alerts only run while
// the app is open: there is no server.
import { registerSidePanel, registerWidgetAction, type WidgetContext } from '@luxalgo/vela/plugin';
import { Emitter, load, save, uid } from '../app/storage';
import { btn, fmtDate, h, icon } from '../app/ui';
import { demand, normalizeSymbol, quoteChanged, quotes } from '../market/feed';
import { formatPrice, symbolParts } from '../watchlist/panel';

export type Condition = 'cross' | 'crossUp' | 'crossDown' | 'above' | 'below';
const CONDITION_LABEL: Record<Condition, string> = {
    cross: 'Cruza',
    crossUp: 'Cruza hacia arriba',
    crossDown: 'Cruza hacia abajo',
    above: 'Mayor que',
    below: 'Menor que',
};

export interface PriceAlert {
    id: string;
    symbol: string;
    condition: Condition;
    level: number;
    once: boolean;
    active: boolean;
    createdAt: number;
    triggeredAt?: number;
    note?: string;
}

interface LogEntry {
    time: number;
    text: string;
}

const alertsChanged = new Emitter<void>();
let alerts: PriceAlert[] = load<PriceAlert[]>('alerts', []).filter((a) => a && typeof a.level === 'number' && typeof a.symbol === 'string');
let logEntries: LogEntry[] = load<LogEntry[]>('alertLog', []);
const lastPrice = new Map<string, number>(); // alert id → last evaluated price
const armed = new Map<string, boolean>(); // above/below repeat hysteresis

function commit(): void {
    save('alerts', alerts);
    demand('alerts', alerts.filter((a) => a.active).map((a) => a.symbol));
    alertsChanged.emit();
}

export const exportAlerts = (): PriceAlert[] => alerts.map((a) => ({ ...a }));
export function importAlerts(raw: unknown): number {
    if (!Array.isArray(raw)) return 0;
    alerts = raw.filter((a: PriceAlert) => a && typeof a.level === 'number' && typeof a.symbol === 'string');
    commit();
    return alerts.length;
}

export function createAlert(symbol: string, condition: Condition, level: number, once = true, note?: string): PriceAlert {
    const a: PriceAlert = { id: uid('a'), symbol: normalizeSymbol(symbol), condition, level, once, active: true, createdAt: Date.now(), note };
    alerts.unshift(a);
    commit();
    void ensurePermission();
    return a;
}

async function ensurePermission(): Promise<void> {
    if ('Notification' in window && Notification.permission === 'default') {
        try {
            await Notification.requestPermission();
        } catch {
            /* user dismissed */
        }
    }
}

let audio: AudioContext | null = null;
function beep(): void {
    try {
        audio ??= new AudioContext();
        const o = audio.createOscillator();
        const g = audio.createGain();
        o.type = 'sine';
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, audio.currentTime);
        g.gain.exponentialRampToValueAtTime(0.2, audio.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.5);
        o.connect(g).connect(audio.destination);
        o.start();
        o.stop(audio.currentTime + 0.55);
    } catch {
        /* audio not available */
    }
}

let toastFn: ((m: string, k?: 'info' | 'success' | 'error') => void) | null = null;

function notify(title: string, body: string): void {
    logEntries.unshift({ time: Date.now(), text: `${title} — ${body}` });
    logEntries = logEntries.slice(0, 100);
    save('alertLog', logEntries);
    alertsChanged.emit();
    toastFn?.(`🔔 ${title}: ${body}`, 'info');
    beep();
    if ('Notification' in window && Notification.permission === 'granted') {
        try {
            new Notification(title, { body, tag: `oc-${title}`, silent: false });
        } catch {
            /* some platforms only allow notifications from a service worker */
        }
    }
}

function evaluate(symbol: string, price: number): void {
    for (const a of alerts) {
        if (!a.active || a.symbol !== symbol) continue;
        const prev = lastPrice.get(a.id);
        lastPrice.set(a.id, price);
        let hit = false;
        switch (a.condition) {
            case 'crossUp':
                hit = prev !== undefined && prev < a.level && price >= a.level;
                break;
            case 'crossDown':
                hit = prev !== undefined && prev > a.level && price <= a.level;
                break;
            case 'cross':
                hit = prev !== undefined && ((prev < a.level && price >= a.level) || (prev > a.level && price <= a.level));
                break;
            case 'above':
            case 'below': {
                const cond = a.condition === 'above' ? price > a.level : price < a.level;
                const wasArmed = armed.get(a.id) ?? true;
                hit = cond && wasArmed;
                armed.set(a.id, !cond); // re-arms once the price is back on the other side
                break;
            }
        }
        if (!hit) continue;
        a.triggeredAt = Date.now();
        if (a.once) a.active = false;
        const parts = symbolParts(a.symbol);
        notify(`${parts.name} ${CONDITION_LABEL[a.condition].toLowerCase()} ${formatPrice(a.level)}`, `Precio: ${formatPrice(price)}${a.note ? ` · ${a.note}` : ''}`);
        commit();
    }
}

export function registerAlerts(): void {
    quoteChanged.on((q) => evaluate(q.symbol, q.price));
    commit();

    // Right-click on the price pane → alert at that price.
    registerWidgetAction({
        id: 'oc.alert-here',
        target: 'context:body',
        icon: 'oc-alert',
        label: 'Crear alerta de precio aquí',
        order: -50,
        when: (ctx) => ctx.pointer?.paneKind === 'price' && typeof ctx.pointer.price === 'number',
        run: (ctx) => {
            const price = ctx.pointer?.price;
            if (typeof price !== 'number') return;
            const sym = normalizeSymbol(ctx.symbol);
            const level = Number(price.toPrecision(8));
            createAlert(sym, 'cross', level, true);
            ctx.toast(`Alerta creada: ${symbolParts(sym).name} cruza ${formatPrice(level)}`, 'success');
        },
    });

    registerSidePanel({
        id: 'oc.alerts',
        title: 'Alertas de precio',
        icon: 'oc-alert',
        order: 20,
        width: 330,
        resizable: true,
        minWidth: 280,
        maxWidth: 560,
        mount(ctx, body) {
            toastFn = (m, k) => ctx.toast(m, k);
            body.classList.add('oc-panel');
            let offIndicatorAlerts: (() => void) | null = null;

            const symInput = h('input.oc-input', { type: 'text', 'aria-label': 'Símbolo', 'data-testid': 'alert-symbol' });
            const condSel = h('select.oc-select', { 'aria-label': 'Condición', 'data-testid': 'alert-condition' });
            for (const [k, v] of Object.entries(CONDITION_LABEL)) condSel.append(h('option', { value: k, text: v }));
            const levelInput = h('input.oc-input', { type: 'number', step: 'any', 'aria-label': 'Precio', 'data-testid': 'alert-level' });
            const freqSel = h('select.oc-select', { 'aria-label': 'Frecuencia' }, h('option', { value: 'once', text: 'Solo una vez' }), h('option', { value: 'repeat', text: 'Cada vez' }));
            const noteInput = h('input.oc-input', { type: 'text', placeholder: 'Nota (opcional)', 'aria-label': 'Nota' });
            const indToggle = h('input', { type: 'checkbox', 'aria-label': 'Notificar alertas de indicadores' });
            indToggle.checked = load<boolean>('notifyIndicatorAlerts', true);
            indToggle.addEventListener('change', () => save('notifyIndicatorAlerts', indToggle.checked));

            const fill = (): void => {
                symInput.value = normalizeSymbol(ctx.symbol);
                const q = quotes.get(symInput.value);
                if (q && !levelInput.value) levelInput.value = String(Number(q.price.toPrecision(8)));
            };
            const create = btn('Crear alerta', { icon: 'oc-plus', text: 'Crear alerta', cls: 'oc-btn-primary', testid: 'alert-create', onClick: () => {
                const level = Number(levelInput.value);
                const sym = symInput.value.trim();
                if (!/^[A-Za-z]+:.+/.test(sym)) return ctx.toast('Símbolo inválido (formato PROVEEDOR:TICKER)', 'error');
                if (!Number.isFinite(level) || level <= 0) return ctx.toast('Precio inválido', 'error');
                createAlert(sym, condSel.value as Condition, level, freqSel.value === 'once', noteInput.value.trim() || undefined);
                levelInput.value = '';
                noteInput.value = '';
                ctx.toast('Alerta creada', 'success');
            } });
            const permBtn = btn('Permitir notificaciones del sistema', { text: 'Permitir notificaciones', onClick: () => void ensurePermission().then(paint) });

            const form = h(
                'div.oc-panel-tools',
                {},
                h('label.oc-field', {}, h('span', { text: 'Símbolo' }), symInput),
                h('div.oc-row', {}, condSel, levelInput),
                h('div.oc-row', {}, freqSel, noteInput),
                h('div.oc-row', {}, create, btn('Usar símbolo y precio del gráfico', { text: 'Del gráfico', onClick: () => {
                    levelInput.value = '';
                    fill();
                } })),
            );
            const list = h('div.oc-list', { 'data-testid': 'alert-list' });
            const logEl = h('div.oc-alert-log');
            const info = h('div.oc-note', {}, icon('oc-alert'), h('span', { text: 'Las alertas se evalúan en este navegador: solo funcionan mientras Outliners Charts esté abierto. También puedes crear una alerta con clic derecho sobre el gráfico.' }));
            const indRow = h('label.oc-check', {}, indToggle, h('span', { text: 'Notificar también las alertas de los indicadores (alertcondition / alert)' }));
            body.append(form, info, h('h4.oc-sub', { text: 'Alertas' }), list, indRow, h('h4.oc-sub', { text: 'Historial' }), logEl, h('div.oc-row', {}, permBtn));

            function paint(): void {
                permBtn.style.display = 'Notification' in window && Notification.permission !== 'granted' ? '' : 'none';
                list.replaceChildren();
                if (!alerts.length) list.append(h('div.oc-empty', { text: 'No hay alertas.' }));
                for (const a of alerts) {
                    const parts = symbolParts(a.symbol);
                    const q = quotes.get(a.symbol);
                    const row = h(
                        `div.oc-alert-row${a.active ? '' : '.off'}`,
                        { 'data-testid': 'alert-row' },
                        h('div', {}, h('b', { text: parts.name }), h('span.oc-muted', { text: ` ${parts.venue}` })),
                        h('div', { text: `${CONDITION_LABEL[a.condition]} ${formatPrice(a.level)} · ${a.once ? 'una vez' : 'cada vez'}${a.note ? ` · ${a.note}` : ''}` }),
                        h('div.oc-muted', { text: `${a.active ? 'Activa' : 'Inactiva'}${q ? ` · último ${formatPrice(q.price)}` : ''}${a.triggeredAt ? ` · disparada ${fmtDate(a.triggeredAt)}` : ''}` }),
                        h(
                            'div.oc-row-actions.show',
                            {},
                            btn(a.active ? 'Pausar' : 'Reactivar', { text: a.active ? 'Pausar' : 'Reactivar', onClick: () => {
                                a.active = !a.active;
                                lastPrice.delete(a.id);
                                armed.delete(a.id);
                                commit();
                            } }),
                            btn('Abrir en el gráfico', { text: 'Ver', onClick: () => ctx.setSymbol(a.symbol) }),
                            btn('Eliminar alerta', { icon: 'oc-trash', onClick: () => {
                                alerts = alerts.filter((x) => x.id !== a.id);
                                commit();
                            } }),
                        ),
                    );
                    list.append(row);
                }
                logEl.replaceChildren(...(logEntries.length ? logEntries.slice(0, 30).map((l) => h('div.oc-log', {}, h('span.oc-log-time', { text: fmtDate(l.time) }), h('span', { text: l.text }))) : [h('div.oc-empty', { text: 'Sin alertas disparadas.' })]));
            }

            const off = alertsChanged.on(paint);
            fill();
            paint();
            return {
                onChart(chart) {
                    offIndicatorAlerts?.();
                    offIndicatorAlerts = chart.on('alert', (al) => {
                        if (!load<boolean>('notifyIndicatorAlerts', true)) return;
                        notify(`${al.indicator ?? 'Indicador'}: ${al.title ?? 'alerta'}`, al.message);
                    });
                    fill();
                },
                onOpen() {
                    fill();
                    paint();
                },
                destroy() {
                    off();
                    offIndicatorAlerts?.();
                },
            };
        },
    });
}

/** Make the toast available before the alerts panel is first opened. */
export function bindAlertToasts(ctx: WidgetContext): void {
    toastFn = (m, k) => ctx.toast(m, k);
}
