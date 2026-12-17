// Local data service for `ECONOMICS:` (M2) and `FX:` / `FX_IDC:` (exchange rates) inside the
// Vite server that INICIAR.bat starts (dev and preview). The downloads, parsing and cache rules
// live in server/macro-core.ts; this file only serves them and keeps the copies on disk
// (node_modules/.cache/outliners-macro).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { getSeries, known, setMacroCacheStore, type Payload } from './macro-core.ts';

let cacheDir = join(process.cwd(), 'node_modules', '.cache', 'outliners-macro');
setMacroCacheStore({
    async read(id) {
        const payload = JSON.parse(await readFile(join(cacheDir, `${id}.json`), 'utf8')) as Payload;
        return { payload, at: Date.parse(payload.updatedAt) || 0 };
    },
    async write(id, payload) {
        await mkdir(cacheDir, { recursive: true });
        await writeFile(join(cacheDir, `${id}.json`), JSON.stringify(payload));
    },
});

// ── Vite plugin ─────────────────────────────────────────────────────────────────────────

function handler(req: IncomingMessage, res: ServerResponse, next: () => void): void {
    const m = /^\/(m2|fx)\/([A-Za-z0-9]{2,8})(?:[?#].*)?$/.exec(req.url ?? '');
    if (!m) return next();
    const kind = m[1] as 'm2' | 'fx';
    const code = m[2]!.toUpperCase();
    const send = (status: number, body: unknown): void => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(body));
    };
    if (!known(kind, code)) {
        send(404, { error: `Serie desconocida: ${code}` });
        return;
    }
    getSeries(kind, code).then(
        (payload) => send(200, payload),
        (err: unknown) => send(502, { error: err instanceof Error ? err.message : String(err) }),
    );
}

/** Serves /api/macro/* from the dev server and from `vite preview`. */
export function macroData(): Plugin {
    return {
        name: 'oc-macro-data',
        configResolved(config) {
            cacheDir = join(config.root, 'node_modules', '.cache', 'outliners-macro');
        },
        configureServer(server) {
            server.middlewares.use('/api/macro', handler);
        },
        configurePreviewServer(server) {
            server.middlewares.use('/api/macro', handler);
        },
    };
}
