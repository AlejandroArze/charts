// Bar Replay controls over Vela's replay engine (workspace.replay): pick the start bar with a
// click or a date, then play / pause / step / change speed / exit. Vela reveals bars one at a
// time to the chart and to the scripts: no future bar is visible while replaying.
import { registerWidgetAction, registerWidgetAttachment, type WidgetContext } from '@luxalgo/vela/plugin';
import { workspace } from '../app/app';
import { btn, h } from '../app/ui';

const SPEEDS: Array<[string, number]> = [
    ['0,5×', 2000],
    ['1×', 1000],
    ['2×', 500],
    ['4×', 250],
    ['10×', 100],
];

class ReplayStrip {
    readonly root: HTMLElement;
    private undock: ReturnType<WidgetContext['dockStrip']> | null = null;
    private readonly status: HTMLElement;
    private readonly playBtn: HTMLButtonElement;
    private readonly speedSel: HTMLSelectElement;
    private readonly dateInput: HTMLInputElement;
    private picking: (() => void) | null = null;
    private offs: Array<() => void> = [];

    constructor(private readonly ctx: WidgetContext) {
        this.status = h('span.oc-replay-status', { text: 'Elige el punto de inicio.', 'data-testid': 'replay-status' });
        this.dateInput = h('input.oc-input', { type: 'datetime-local', 'aria-label': 'Fecha de inicio' });
        this.speedSel = h('select.oc-select', { 'aria-label': 'Velocidad' });
        for (const [label, ms] of SPEEDS) this.speedSel.append(h('option', { value: String(ms), text: label, selected: ms === 1000 }));
        this.speedSel.addEventListener('change', () => {
            const r = this.replay();
            if (r?.state.playing) r.play(Number(this.speedSel.value));
        });
        this.playBtn = btn('Reproducir / pausar', { icon: 'oc-play', text: 'Reproducir', testid: 'replay-play', onClick: () => this.togglePlay() });
        this.root = h(
            'div.oc-replay',
            { 'data-testid': 'replay-strip' },
            h('b.oc-replay-title', { text: 'Bar Replay' }),
            btn('Haz clic en el gráfico para elegir la vela de inicio', { text: 'Elegir vela', cls: 'oc-btn-primary', testid: 'replay-pick', onClick: () => this.pickBar() }),
            this.dateInput,
            btn('Iniciar desde la fecha', { text: 'Ir a fecha', onClick: () => void this.startFromDate() }),
            this.playBtn,
            btn('Avanzar una vela', { icon: 'oc-step', text: 'Paso', testid: 'replay-step', onClick: () => this.step() }),
            this.speedSel,
            btn('Salir del replay y volver al tiempo real', { icon: 'oc-stop', text: 'Salir', testid: 'replay-exit', onClick: () => this.exit() }),
            this.status,
        );
    }

    private replay() {
        return workspace()?.replay ?? null;
    }

    get isOpen(): boolean {
        return this.undock !== null;
    }

    open(): void {
        if (this.undock) return;
        this.undock = this.ctx.dockStrip(this.root, { position: 'above-bottombar' });
        const r = this.replay();
        if (r) {
            this.offs.push(
                r.on('replay:start', () => this.paint()),
                r.on('replay:step', () => this.paint()),
                r.on('replay:play', () => this.paint()),
                r.on('replay:pause', () => this.paint()),
                r.on('replay:end', (e) => {
                    this.paint(e.reason === 'finished' ? 'Fin del historial: el replay terminó.' : 'Replay finalizado.');
                }),
            );
        }
        this.paint();
    }

    close(): void {
        this.cancelPick();
        for (const off of this.offs.splice(0)) off();
        this.undock?.();
        this.undock = null;
    }

    private paint(message?: string): void {
        const r = this.replay();
        const st = r?.state;
        const playing = !!st?.playing;
        this.playBtn.querySelector('span:last-child')!.textContent = playing ? 'Pausar' : 'Reproducir';
        if (message) {
            this.status.textContent = message;
            return;
        }
        if (!st?.active) {
            this.status.textContent = 'Elige la vela de inicio (clic en el gráfico) o una fecha.';
            return;
        }
        const when = st.cursorTime ? new Date(st.cursorTime).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
        this.status.textContent = `${playing ? 'Reproduciendo' : 'En pausa'} · ${when} · faltan ${st.remaining} velas`;
    }

    private pickBar(): void {
        this.cancelPick();
        this.status.textContent = 'Haz clic en la vela desde la que quieres empezar…';
        const chart = this.ctx.chart;
        const off = chart.renderer.onClick((e) => {
            if (e.time === null) return;
            this.cancelPick();
            void this.start(e.time);
        });
        this.picking = off;
    }

    private cancelPick(): void {
        this.picking?.();
        this.picking = null;
    }

    private async startFromDate(): Promise<void> {
        const t = Date.parse(this.dateInput.value);
        if (!Number.isFinite(t)) {
            this.status.textContent = 'Fecha inválida.';
            return;
        }
        await this.start(t);
    }

    private async start(from: number): Promise<void> {
        const r = this.replay();
        if (!r) return;
        try {
            await r.start({ from });
            this.paint();
        } catch (err) {
            this.paint(`No se pudo iniciar: ${err instanceof Error ? err.message : String(err)}`);
        }
    }

    private togglePlay(): void {
        const r = this.replay();
        if (!r?.state.active) {
            this.paint('Primero elige la vela de inicio.');
            return;
        }
        if (r.state.playing) r.pause();
        else r.play(Number(this.speedSel.value));
        this.paint();
    }

    private step(): void {
        const r = this.replay();
        if (!r?.state.active) {
            this.paint('Primero elige la vela de inicio.');
            return;
        }
        r.step();
        this.paint();
    }

    exit(): void {
        const r = this.replay();
        if (r?.state.active) r.stop();
        this.close();
    }
}

let strip: ReplayStrip | null = null;

export function registerReplay(): void {
    registerWidgetAttachment({
        id: 'oc.replay',
        mount(ctx) {
            strip = new ReplayStrip(ctx);
            return () => {
                strip?.close();
                strip = null;
            };
        },
    });
    registerWidgetAction({
        id: 'oc.replay',
        target: 'topbar',
        align: 'left',
        icon: 'oc-replay',
        label: 'Replay',
        run: () => {
            if (!strip) return;
            if (strip.isOpen) strip.exit();
            else strip.open();
        },
    });
}
