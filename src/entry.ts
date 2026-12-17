// Entry point. Locally it just starts the app (src/main.ts). In Outliners mode it first loads
// the user's state and alerts from the account (src/cloud/*), because several stores read
// localStorage as soon as their module loads.
import { CLOUD } from './cloud/config';

function bootError(message: string, retry: boolean): void {
    const sub = document.querySelector('#oc-splash .oc-splash-sub');
    document.querySelector('#oc-splash .oc-splash-bar')?.remove();
    if (!sub) return;
    sub.textContent = message;
    if (retry) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'oc-btn oc-btn-primary';
        btn.textContent = 'Reintentar';
        btn.style.marginTop = '14px';
        btn.onclick = () => location.reload();
        sub.after(btn);
    }
}

async function start(): Promise<void> {
    if (CLOUD) {
        const [{ hydrate }, { hydrateAlerts, setInitialEventId }, { ApiError }] = await Promise.all([import('./cloud/sync'), import('./cloud/alerts'), import('./cloud/api')]);
        try {
            await hydrate();
            setInitialEventId(await hydrateAlerts());
        } catch (err) {
            const status = err instanceof ApiError ? err.status : 0;
            if (status === 401) return bootError('Inicia sesión en Outliners para usar Outliners View.', false);
            if (status === 403) return bootError('Tu cuenta no tiene acceso a Outliners View.', false);
            return bootError('No se pudo cargar tu espacio de trabajo. Revisa tu conexión.', true);
        }
    }
    await import('./main');
}

void start();
