// The one place that holds the running workspace. Modules register their Vela
// contributions at import time (the SDK's rule) and read the shell from here once it
// exists; plugin callbacks still prefer the `ctx` Vela hands them.
import type { VelaWorkspace } from '@luxalgo/vela/workspace';

let current: VelaWorkspace | null = null;
const waiters: Array<(ws: VelaWorkspace) => void> = [];

export function setWorkspace(ws: VelaWorkspace): void {
    current = ws;
    for (const w of waiters.splice(0)) w(ws);
}

/** The running workspace, or null before boot. */
export function workspace(): VelaWorkspace | null {
    return current;
}

/** Resolves once the workspace exists. */
export function whenWorkspace(): Promise<VelaWorkspace> {
    return current ? Promise.resolve(current) : new Promise((resolve) => waiters.push(resolve));
}

export const VERSIONS = {
    app: __APP_VERSION__,
    pinets: __PINETS_VERSION__,
    vela: __VELA_VERSION__,
    velaPinets: __VELA_PINETS_VERSION__,
    monaco: __MONACO_VERSION__,
} as const;
