// Price alerts in Outliners mode: the account is the source of truth and Outliners' servers
// evaluate them on the exchanges' live prices, so they fire (push notification on the phone,
// web notification, Outliners notification list) even with the app closed.
//
// The app keeps working as before on its local list: every local change uploads the whole list
// (the server reconciles it and answers the canonical list, including alerts it triggered),
// and while the app is open the list and the triggered-alerts log are refreshed every 20 s.
// The local evaluation still runs while the app is open, only for an immediate in-app toast:
// it no longer changes the alerts (the server does).
import { api } from './api';

export interface CloudAlert {
    id: string;
    symbol: string;
    condition: 'cross' | 'crossUp' | 'crossDown' | 'above' | 'below';
    level: number;
    once: boolean;
    active: boolean;
    createdAt: number;
    triggeredAt?: number;
    note?: string;
}

export interface CloudAlertEvent {
    id: number;
    alertId: string;
    title: string;
    body: string;
    time: number;
}

export interface AlertsPayload {
    alerts: CloudAlert[];
    events: CloudAlertEvent[];
}

export const fetchAlerts = (): Promise<AlertsPayload> => api<AlertsPayload>('/alerts');
export const uploadAlerts = (alerts: CloudAlert[]): Promise<AlertsPayload> => api<AlertsPayload>('/alerts', { method: 'PUT', body: JSON.stringify({ alerts }) });

export const eventsToLog = (events: CloudAlertEvent[]): Array<{ time: number; text: string }> => events.map((e) => ({ time: e.time, text: `${e.title} — ${e.body}` }));

/** Loads the account's alerts into localStorage before the alerts store reads it. */
let hydratedJson: string | null = null;
/** What hydration wrote: a different value at startup means a backup import or reset changed it. */
export const hydratedAlertsJson = (): string | null => hydratedJson;

export async function hydrateAlerts(): Promise<number> {
    const data = await fetchAlerts();
    hydratedJson = JSON.stringify(data.alerts);
    localStorage.setItem('oc.alerts', hydratedJson);
    localStorage.setItem('oc.alertLog', JSON.stringify(eventsToLog(data.events)));
    return data.events.reduce((max, e) => Math.max(max, e.id), 0);
}

let firstEventId = 0;
export const setInitialEventId = (id: number): void => {
    firstEventId = id;
};
export const initialEventId = (): number => firstEventId;
