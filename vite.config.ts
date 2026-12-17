import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { macroData } from './server/macro.ts';

// Versions are read from the INSTALLED packages, so the UI (and the "Adaptar con IA"
// prompt) always reports what really runs, never a hard-coded guess.
const readVersion = (relPath: string): string =>
    JSON.parse(readFileSync(new URL(relPath, import.meta.url), 'utf8')).version as string;
const versionOf = (pkg: string): string => readVersion(`./node_modules/${pkg}/package.json`);

/**
 * `virtual:vela-pinets-worker` — the OFFICIAL @luxalgo/vela-pinets worker script, unmodified.
 * PineWorkerEngine keeps it as a private string constant (`worker_default`) that it would
 * start as a same-origin Blob worker; the app starts that same code inside a sandboxed
 * iframe instead (see src/pine/sandbox.ts), through the engine's `createWorker` option.
 * The string literal is read from the installed dist file and evaluated in an empty VM
 * context, so the bytes are exactly the ones the package ships.
 */
function velaPinetsWorker(): Plugin {
    const VIRTUAL = 'virtual:vela-pinets-worker';
    const RESOLVED = '\0' + VIRTUAL;
    const dist = fileURLToPath(new URL('./node_modules/@luxalgo/vela-pinets/dist/index.js', import.meta.url));
    const extract = (): string => {
        const src = readFileSync(dist, 'utf8');
        const marker = 'var worker_default = ';
        const at = src.indexOf(marker);
        if (at < 0) throw new Error(`worker_default not found in ${dist}`);
        const start = at + marker.length;
        const quote = src[start];
        if (quote !== "'" && quote !== '"' && quote !== '`') throw new Error('worker_default is not a string literal');
        let i = start + 1;
        while (i < src.length && src[i] !== quote) i += src[i] === '\\' ? 2 : 1;
        const code = runInNewContext(src.slice(start, i + 1)) as unknown;
        if (typeof code !== 'string' || code.length < 10_000) throw new Error('worker_default literal looks wrong');
        return code;
    };
    let cached: string | null = null;
    return {
        name: 'oc-vela-pinets-worker',
        resolveId(id) {
            return id === VIRTUAL ? RESOLVED : undefined;
        },
        load(id) {
            if (id !== RESOLVED) return undefined;
            cached ??= extract();
            return `export default ${JSON.stringify(cached)};`;
        },
    };
}

/**
 * App name in index.html: «Outliners Charts» locally, «Outliners View» in the Outliners build.
 */
function appIdentity(outliners: boolean): Plugin {
    const [title, subtitle] = outliners ? ['Outliners View', 'View'] : ['Outliners Charts', 'Charts'];
    return {
        name: 'oc-app-identity',
        transformIndexHtml: (html) => html.replaceAll('%OC_APP_TITLE%', title).replaceAll('%OC_APP_SUBTITLE%', subtitle),
    };
}

// `vite build --mode outliners` (npm run build:outliners) builds the app that the Outliners
// platform serves at /ov-app/ as «Outliners View» (state in the user's account, alerts on the
// server, M2/FX from Outliners' backend): see src/cloud/config.ts.
export default defineConfig(({ mode }) => ({
    base: mode === 'outliners' ? '/ov-app/' : '/',
    // macroData: M2 and exchange rates for ECONOMICS:/FX:/FX_IDC: symbols (server/macro.ts).
    plugins: [velaPinetsWorker(), macroData(), appIdentity(mode === 'outliners')],
    define: {
        'import.meta.env.VITE_OUTLINERS_CLOUD': JSON.stringify(mode === 'outliners' ? '1' : ''),
        'import.meta.env.VITE_OUTLINERS_API': JSON.stringify('/api/outliners-view'),
        __APP_VERSION__: JSON.stringify(readVersion('./package.json')),
        __PINETS_VERSION__: JSON.stringify(versionOf('pinets')),
        __VELA_VERSION__: JSON.stringify(versionOf('@luxalgo/vela')),
        __VELA_PINETS_VERSION__: JSON.stringify(versionOf('@luxalgo/vela-pinets')),
        __MONACO_VERSION__: JSON.stringify(versionOf('monaco-editor')),
    },
    server: { port: 5173, strictPort: true, host: '127.0.0.1' },
    preview: { port: 5173, strictPort: true, host: '127.0.0.1' },
    worker: { format: 'es' },
    build: { target: 'es2022', chunkSizeWarningLimit: 12000, sourcemap: false },
}));
