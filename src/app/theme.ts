// Visual identity: Outliners dark/light themes (Vela's theme registry), the brand button and
// the theme toggle in the topbar, and the "Acerca de" dialog with versions and attributions.
import { APP_NAME, CLOUD, SOURCE_URL } from '../cloud/config';
import { createTheme, registerTheme } from '@luxalgo/vela';
import { registerWidgetAction, type WidgetContext } from '@luxalgo/vela/plugin';
import { Dialog } from '@luxalgo/vela/ui';
import { workspace, VERSIONS } from './app';
import { load, save } from './storage';

export type ThemeMode = 'dark' | 'light';
export const THEME_IDS: Record<ThemeMode, string> = { dark: 'outliners-dark', light: 'outliners-light' };

/** Outliners brandbook 2025: color palette (dark to light) and the gradient's mint end. */
export const BRAND = {
    ink: '#041111',
    ink2: '#0D1916',
    deep: '#042320',
    pine: '#02403B',
    teal: '#027268',
    green: '#25A091',
    mint: '#51DFC5',
} as const;

/** Montserrat is the brandbook's text face. It styles the app's chrome only: the chart canvas
 *  keeps the narrower system sans so prices still fit the fixed-width price axis. */
export const BRAND_FONT = "'Montserrat Variable', Montserrat, 'Segoe UI', system-ui, sans-serif";

export function registerThemes(): void {
    registerTheme({
        id: THEME_IDS.dark,
        label: 'Outliners oscuro',
        theme: createTheme({
            base: 'dark',
            accent: BRAND.green,
            radius: 'md',
            colors: { background: BRAND.ink, grid: '#0B1F1C', border: '#123430', up: BRAND.green, down: '#EF5350', accent: BRAND.green },
            tokens: { font: BRAND_FONT, 'accent-bright': '#2EB5A3', 'fg-on-fill': '#FFFFFF', 'surface-elev': BRAND.ink2, 'surface-overlay': BRAND.ink2 },
        }),
    });
    registerTheme({
        id: THEME_IDS.light,
        label: 'Outliners claro',
        theme: createTheme({
            base: 'light',
            accent: BRAND.teal,
            radius: 'md',
            colors: { background: '#FFFFFF', grid: '#EDF3F2', border: '#D3E0DD', up: BRAND.green, down: '#E5484D', accent: BRAND.teal },
            tokens: { font: BRAND_FONT, 'accent-bright': '#03857A', 'fg-on-fill': '#FFFFFF' },
        }),
    });
}

export const themeMode = (): ThemeMode => load<ThemeMode>('theme', 'dark');

export function applyThemeMode(mode: ThemeMode): void {
    save('theme', mode);
    document.documentElement.dataset.ocTheme = mode;
    workspace()?.setTheme(THEME_IDS[mode]);
}

function aboutDialog(ctx: WidgetContext): void {
    const body = document.createElement('div');
    body.className = 'oc-about';
    body.innerHTML = `
      <div class="oc-about-head"><span class="oc-about-logo"></span><div><b>${APP_NAME}</b><small>v${VERSIONS.app} · ${CLOUD ? 'parte de la plataforma Outliners' : 'uso personal, no comercial'}</small></div></div>
      <p>${CLOUD ? 'Análisis técnico dentro de Outliners' : 'Plataforma personal de análisis técnico'}. Datos de mercado públicos de Binance, Coinbase y Hyperliquid (sin claves de API).</p>
      <table class="oc-kv">
        <tr><td>Motor de gráficos</td><td>Vela™ ${VERSIONS.vela} (LuxAlgo, Apache-2.0)</td></tr>
        <tr><td>Motor de scripts</td><td>PineTS ${VERSIONS.pinets} (LuxAlgo, AGPL-3.0)</td></tr>
        <tr><td>Puente Vela–PineTS</td><td>vela-pinets ${VERSIONS.velaPinets} (LuxAlgo, AGPL-3.0)</td></tr>
        <tr><td>Editor de código</td><td>Monaco Editor ${VERSIONS.monaco} (Microsoft, MIT)</td></tr>
      </table>
      <p class="oc-muted">Gráficos con tecnología <a href="https://velacharts.dev" target="_blank" rel="noopener noreferrer">Vela™</a>.
      Pine Script® es una marca de TradingView, Inc.; esta aplicación no está afiliada a TradingView ni a LuxAlgo.
      Las señales de los indicadores de ejemplo son ejemplos técnicos, no recomendaciones de inversión.</p>
      <p class="oc-muted">Software libre bajo la licencia GNU AGPL-3.0: <a href="${SOURCE_URL}" target="_blank" rel="noopener noreferrer">código fuente</a>.</p>`;
    const dlg = new Dialog({ title: `Acerca de ${APP_NAME}`, content: body, host: ctx.host, closeOnBackdrop: true, onOpenChange: (o) => !o && setTimeout(() => dlg.destroy(), 300) });
    dlg.show();
}

export function registerThemeActions(): void {
    registerWidgetAction({
        id: 'oc.brand',
        target: 'topbar',
        align: 'left',
        order: -1000,
        icon: 'oc-logo',
        label: 'Outliners Charts',
        run: (ctx) => aboutDialog(ctx),
    });
    registerWidgetAction({
        id: 'oc.theme',
        target: 'topbar',
        icon: 'oc-sun',
        iconOnly: true,
        label: 'Cambiar tema claro/oscuro',
        run: () => applyThemeMode(themeMode() === 'dark' ? 'light' : 'dark'),
    });
}
