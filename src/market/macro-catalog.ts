// The macro-economic data behind `ECONOMICS:` (money supply M2 by economy) and the currencies
// behind `FX:` / `FX_IDC:` (daily exchange rates). Shared by the browser (symbol checks, the
// data provider) and the local Vite server (server/macro.ts), which downloads every series from
// an official, free source that needs no API key. Where no such source gives the exact national
// M2 that TradingView shows, `approx` says what is used instead (shown in the editor console).

export interface M2Series {
    /** The code after `ECONOMICS:` (TradingView's naming, e.g. `USM2`). */
    code: string;
    /** Economy, in Spanish. */
    country: string;
    /** Currency of the values (ISO 4217). */
    currency: string;
    /** Who publishes it, in Spanish. */
    source: string;
    /** Present when the series is not exactly the national M2: what is used instead, in Spanish,
     *  worded to follow «usa…». Why: docs/DATOS-MACRO.md. */
    approx?: string;
}

export const M2_SERIES: readonly M2Series[] = [
    { code: 'USM2', country: 'Estados Unidos', currency: 'USD', source: 'Reserva Federal de EE. UU. (FRED, serie M2SL)' },
    { code: 'EUM2', country: 'Zona euro', currency: 'EUR', source: 'Banco Central Europeo (BSI, M2)' },
    { code: 'CNM2', country: 'China', currency: 'CNY', source: 'Banco Popular de China, publicado por el centro de datos de Eastmoney' },
    { code: 'JPM2', country: 'Japón', currency: 'JPY', source: 'Banco de Japón (MD02, M2 promedio mensual)' },
    { code: 'GBM2', country: 'Reino Unido', currency: 'GBP', source: 'Banco de Inglaterra (serie LPMVWYH)' },
    { code: 'CAM2', country: 'Canadá', currency: 'CAD', source: 'Banco de Canadá (Valet, M2 bruto)' },
    { code: 'CHM2', country: 'Suiza', currency: 'CHF', source: 'Banco Nacional Suizo (snbmonagg, M2)' },
    {
        code: 'FIM2',
        country: 'Finlandia',
        currency: 'EUR',
        source: 'Banco Central Europeo (BSI, aporte de Finlandia)',
        approx: 'los depósitos de Finlandia que forman el M2, sin el efectivo',
    },
    { code: 'RUM2', country: 'Rusia', currency: 'RUB', source: 'Banco de Rusia (servicio de datos, M2)' },
    {
        code: 'NZM2',
        country: 'Nueva Zelanda',
        currency: 'NZD',
        source: 'FMI (MFS_MA)',
        approx: 'el dinero amplio del FMI',
    },
    { code: 'TWM2', country: 'Taiwán', currency: 'TWD', source: 'Banco Central de la República de China (Taiwán), M2 promedio diario' },
    { code: 'HKM2', country: 'Hong Kong', currency: 'HKD', source: 'Autoridad Monetaria de Hong Kong (M2 total)' },
    {
        code: 'INM2',
        country: 'India',
        currency: 'INR',
        source: 'OCDE, vía FRED (M1 de India)',
        approx: 'el M1 de la OCDE, con último dato en octubre de 2023',
    },
    {
        code: 'PHM2',
        country: 'Filipinas',
        currency: 'PHP',
        source: 'FMI (MFS_MA)',
        approx: 'el dinero amplio del FMI, con último dato en septiembre de 2023',
    },
    { code: 'SGM2', country: 'Singapur', currency: 'SGD', source: 'Autoridad Monetaria de Singapur, vía SingStat' },
    { code: 'BRM2', country: 'Brasil', currency: 'BRL', source: 'Banco Central do Brasil (SGS, serie 27810)' },
    {
        code: 'COM2',
        country: 'Colombia',
        currency: 'COP',
        source: 'FMI (MFS_MA)',
        approx: 'el dinero amplio del FMI',
    },
    { code: 'MXM2', country: 'México', currency: 'MXN', source: 'FMI (MFS_MA)', approx: 'el dinero amplio del FMI' },
    {
        code: 'AEM2',
        country: 'Emiratos Árabes Unidos',
        currency: 'AED',
        source: 'FMI (MFS_MA)',
        approx: 'el dinero amplio del FMI',
    },
    { code: 'TRM2', country: 'Turquía', currency: 'TRY', source: 'FMI (MFS_MA)', approx: 'el dinero amplio del FMI' },
    {
        code: 'ZAM2',
        country: 'Sudáfrica',
        currency: 'ZAR',
        source: 'FMI (MFS_MA)',
        approx: 'el dinero amplio del FMI',
    },
];

export const M2_BY_CODE: ReadonlyMap<string, M2Series> = new Map(M2_SERIES.map((s) => [s.code, s]));

/** Currencies the FX series cover, with where their daily rate against the US dollar comes from. */
export const FX_CURRENCIES: Readonly<Record<string, string>> = {
    USD: 'dólar estadounidense (base)',
    EUR: 'Reserva Federal (FRED, H.10)',
    GBP: 'Reserva Federal (FRED, H.10)',
    JPY: 'Reserva Federal (FRED, H.10)',
    CHF: 'Reserva Federal (FRED, H.10)',
    CAD: 'Reserva Federal (FRED, H.10)',
    AUD: 'Reserva Federal (FRED, H.10)',
    NZD: 'Reserva Federal (FRED, H.10)',
    CNY: 'Reserva Federal (FRED, H.10)',
    HKD: 'Reserva Federal (FRED, H.10)',
    TWD: 'Reserva Federal (FRED, H.10)',
    INR: 'Reserva Federal (FRED, H.10)',
    SGD: 'Reserva Federal (FRED, H.10)',
    KRW: 'Reserva Federal (FRED, H.10)',
    THB: 'Reserva Federal (FRED, H.10)',
    MYR: 'Reserva Federal (FRED, H.10)',
    LKR: 'Reserva Federal (FRED, H.10)',
    BRL: 'Reserva Federal (FRED, H.10)',
    MXN: 'Reserva Federal (FRED, H.10)',
    ZAR: 'Reserva Federal (FRED, H.10)',
    SEK: 'Reserva Federal (FRED, H.10)',
    NOK: 'Reserva Federal (FRED, H.10)',
    DKK: 'Reserva Federal (FRED, H.10)',
    PHP: 'Banco Central Europeo (cruce con EUR/USD)',
    TRY: 'Banco Central Europeo (cruce con EUR/USD)',
    IDR: 'Banco Central Europeo (cruce con EUR/USD)',
    ILS: 'Banco Central Europeo (cruce con EUR/USD)',
    PLN: 'Banco Central Europeo (cruce con EUR/USD)',
    CZK: 'Banco Central Europeo (cruce con EUR/USD)',
    HUF: 'Banco Central Europeo (cruce con EUR/USD)',
    RON: 'Banco Central Europeo (cruce con EUR/USD)',
    BGN: 'Banco Central Europeo (cruce con EUR/USD)',
    ISK: 'Banco Central Europeo (cruce con EUR/USD)',
    RUB: 'Banco de Rusia (cotización oficial)',
    COP: 'Superintendencia Financiera de Colombia (TRM, datos.gov.co)',
    AED: 'paridad fija oficial: 3,6725 AED por USD',
    FIM: 'marco finlandés: tasa fija 5,94573 FIM por EUR desde 1999',
};

/** Symbol prefixes this data serves (upper case, as in Pine). */
export const MACRO_PREFIXES: readonly string[] = ['ECONOMICS', 'FX', 'FX_IDC'];

/** `EURUSD` → `['EUR', 'USD']` when both currencies are covered, else null. */
export function parseFxPair(ticker: string): [string, string] | null {
    const m = /^([A-Z]{3})([A-Z]{3})$/.exec(ticker.trim().toUpperCase());
    if (!m || !(m[1]! in FX_CURRENCIES) || !(m[2]! in FX_CURRENCIES)) return null;
    return [m[1]!, m[2]!];
}

/** Whether `PREFIX:TICKER` (one symbol, no operators) is served by the macro data. */
export function macroSymbolSupported(prefix: string, ticker: string): boolean {
    const p = prefix.toUpperCase();
    if (p === 'ECONOMICS') return M2_BY_CODE.has(ticker.trim().toUpperCase());
    if (p === 'FX' || p === 'FX_IDC') return parseFxPair(ticker) !== null;
    return false;
}
