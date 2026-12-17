// Calls to the Outliners backend. On the web the page is same-origin with Outliners, so the
// session cookie authenticates; inside the mobile app (WebView) the app passes the Supabase
// access token (`window.__OV_TOKEN`, or `injectedObjectJson()` where early injection is not
// reliable, i.e. Android) and hands a fresh one through `window.__ovSetToken` when asked (the
// token lasts about an hour).
import { API_BASE } from './config';

declare global {
    interface Window {
        __OV_TOKEN?: string;
        __ovSetToken?: (token: string) => void;
        ReactNativeWebView?: { postMessage(message: string): void; injectedObjectJson?: () => string | undefined };
    }
}

export class ApiError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
    }
}

function injectedToken(): string | undefined {
    try {
        const raw = window.ReactNativeWebView?.injectedObjectJson?.();
        const token = raw ? (JSON.parse(raw) as { token?: unknown }).token : undefined;
        return typeof token === 'string' ? token : undefined;
    } catch {
        return undefined;
    }
}
window.__OV_TOKEN ??= injectedToken();

let waiters: Array<(token: string | null) => void> = [];
window.__ovSetToken = (token: string) => {
    window.__OV_TOKEN = token;
    for (const w of waiters.splice(0)) w(token);
};

/** Asks the mobile app for a fresh token (resolves null outside the app or after 8 s). */
function freshToken(): Promise<string | null> {
    const bridge = window.ReactNativeWebView;
    if (!bridge) return Promise.resolve(null);
    return new Promise((resolve) => {
        waiters.push(resolve);
        bridge.postMessage(JSON.stringify({ type: 'ov:token' }));
        setTimeout(() => {
            waiters = waiters.filter((w) => w !== resolve);
            resolve(null);
        }, 8000);
    });
}

/** Tells the host (Outliners page or mobile app) that the session is gone or has no access. */
export function reportAuthProblem(status: number): void {
    const message = { type: 'ov:auth', status };
    window.ReactNativeWebView?.postMessage(JSON.stringify(message));
    if (window.parent !== window) window.parent.postMessage(message, location.origin);
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const run = (): Promise<Response> => {
        const headers = new Headers(init.headers);
        if (init.body !== undefined && !headers.has('content-type')) headers.set('content-type', 'application/json');
        if (window.__OV_TOKEN) headers.set('authorization', `Bearer ${window.__OV_TOKEN}`);
        return fetch(API_BASE + path, { ...init, headers, credentials: 'same-origin', cache: 'no-store' });
    };
    let res = await run();
    if (res.status === 401 && window.ReactNativeWebView && (await freshToken())) res = await run();
    if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 401 || res.status === 403) reportAuthProblem(res.status);
        throw new ApiError(res.status, body.error ?? `Outliners respondió ${res.status}`);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
}
