// Outliners mode ("cloud"): the same app, hosted inside the Outliners platform as
// «Outliners View». Built with `npm run build:outliners` (Vite mode `outliners`, .env.outliners).
// In this mode the per-user state (charts, drawings, scripts, watchlists, preferences) lives in
// the user's Outliners account instead of only in this browser, price alerts are evaluated by
// Outliners' servers (they notify with the app closed), and M2/FX data comes from Outliners'
// backend. Locally (INICIAR.bat / npm run dev) nothing of this is active.

export const CLOUD = import.meta.env.VITE_OUTLINERS_CLOUD === '1';
/** Base of the Outliners endpoints (same origin as the page). */
export const API_BASE = import.meta.env.VITE_OUTLINERS_API || '/api/outliners-view';
export const APP_NAME = CLOUD ? 'Outliners View' : 'Outliners Charts';
/** Public repository with the source this build runs (AGPL-3.0 §13). */
export const SOURCE_URL = 'https://github.com/outlinersclub-cpu/outliners-charts';
