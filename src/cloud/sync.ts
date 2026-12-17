// Account sync of the app state (Outliners mode only).
//
// The app keeps all of its state in localStorage: Vela's workspace document under
// WORKSPACE_KEY (charts, drawings, indicators, scripts on the charts — written ~500 ms after
// each change) and the app stores under `oc.*` (library, watchlists, preferences…). Rather than
// touching every store, this module mirrors those keys to the account:
//   1. hydrate(): before any app module loads, the account's copy replaces this browser's copy
//      (another account may have used this browser), so every store starts from the account.
//   2. Every later write to a synced key is uploaded (debounced, retried, flushed when the page
//      is hidden or closed).
// Not synced: JavaScript-mode consents (per device, like in the backup) and the price alerts,
// which have their own endpoint because the server evaluates them (src/cloud/alerts.ts).
// Two devices editing at once: last write wins, key by key.
import { WORKSPACE_KEY } from '../app/storage';
import { api, ApiError } from './api';

const LOCAL_ONLY = new Set(['oc.jsConsent', 'oc.alerts', 'oc.alertLog', 'oc.ovUser']);
export const isSynced = (key: string): boolean => key === WORKSPACE_KEY || (key.startsWith('oc.') && !LOCAL_ONLY.has(key));

interface StateResponse {
    userId: string;
    state: Record<string, string>;
}

const lastSynced = new Map<string, string | null>();
const dirty = new Set<string>();
let timer = 0;
let retryMs = 0;
let inFlight: Promise<void> | null = null;
let failedNotified = false;

function keysOfThisOrigin(): string[] {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) keys.push(k);
    }
    return keys;
}

/** Replaces this browser's copy with the account's one. Must run before the app modules load. */
export async function hydrate(): Promise<void> {
    const data = await api<StateResponse>('/state');
    const previousUser = localStorage.getItem('oc.ovUser');
    for (const k of keysOfThisOrigin()) {
        if (isSynced(k)) localStorage.removeItem(k);
        // A different account on this browser: its JavaScript consents don't carry over.
        else if (k === 'oc.jsConsent' && previousUser !== JSON.stringify(data.userId)) localStorage.removeItem(k);
    }
    for (const [k, v] of Object.entries(data.state)) {
        if (!isSynced(k) || typeof v !== 'string') continue;
        localStorage.setItem(k, v);
        lastSynced.set(k, v);
    }
    localStorage.setItem('oc.ovUser', JSON.stringify(data.userId));
    installWriteHook();
}

function installWriteHook(): void {
    const proto = Storage.prototype;
    const setItem = proto.setItem;
    const removeItem = proto.removeItem;
    proto.setItem = function (this: Storage, key: string, value: string) {
        setItem.call(this, key, value);
        if (this === localStorage && isSynced(key)) mark(key);
    };
    proto.removeItem = function (this: Storage, key: string) {
        removeItem.call(this, key);
        if (this === localStorage && isSynced(key)) mark(key);
    };
    const flushNow = (): void => void flush(true);
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushNow());
}

function mark(key: string): void {
    dirty.add(key);
    if (!timer) timer = window.setTimeout(() => void flush(false), 1500);
}

function toast(message: string, kind: 'info' | 'success' | 'error'): void {
    (window as unknown as { __ws?: { toast(m: string, k?: string, ms?: number): void } }).__ws?.toast(message, kind, 6000);
}

async function flush(leaving: boolean): Promise<void> {
    window.clearTimeout(timer);
    timer = 0;
    if (inFlight) {
        await inFlight;
        if (!dirty.size) return;
    }
    const set: Record<string, string> = {};
    const remove: string[] = [];
    for (const k of dirty) {
        const v = localStorage.getItem(k);
        if (v === (lastSynced.get(k) ?? null)) continue;
        if (v === null) remove.push(k);
        else set[k] = v;
    }
    const sent = [...dirty];
    dirty.clear();
    if (!Object.keys(set).length && !remove.length) return;
    const body = JSON.stringify({ set, remove });
    inFlight = (async () => {
        try {
            // keepalive lets the request outlive the page, up to 64 KB of body.
            await api('/state', { method: 'PUT', body, keepalive: leaving && body.length < 60_000 });
            for (const [k, v] of Object.entries(set)) lastSynced.set(k, v);
            for (const k of remove) lastSynced.set(k, null);
            retryMs = 0;
            if (failedNotified) toast('Cambios guardados en tu cuenta.', 'success');
            failedNotified = false;
        } catch (err) {
            for (const k of sent) dirty.add(k);
            if (err instanceof ApiError && err.status === 413) {
                toast('No se pudo guardar en tu cuenta: el espacio de trabajo es demasiado grande. Quita dibujos o scripts.', 'error');
                return;
            }
            if (!failedNotified) toast('No se pudieron guardar los cambios en tu cuenta. Reintentando…', 'error');
            failedNotified = true;
            retryMs = Math.min(retryMs ? retryMs * 2 : 5000, 60_000);
            if (!leaving) timer = window.setTimeout(() => void flush(false), retryMs);
        }
    })();
    try {
        await inFlight;
    } finally {
        inFlight = null;
    }
}
