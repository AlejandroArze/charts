// «Adaptar con IA»: builds the conversion prompt from the user's template (kept VERBATIM;
// only the three [INSERTAR AUTOMÁTICAMENTE] markers are filled, in order) and copies it to
// the clipboard. No AI API is called: the user pastes it into the assistant of their choice.
import { VERSIONS } from '../app/app';
import { copyText } from '../app/storage';

export const AI_PROMPT_TEMPLATE = `Convierte el siguiente indicador de TradingView escrito en Pine Script a código compatible con PineTS de LuxAlgo.

Documentación oficial:

https://github.com/LuxAlgo/PineTS

https://vela.dev/docs/pinets/getting-started/

Consulta la documentación y las funciones soportadas por la versión de PineTS indicada.

Requisitos:

- Conserva los cálculos matemáticos originales.
- Conserva las señales de compra y venta.
- Conserva las condiciones y parámetros configurables.
- Conserva colores, líneas, bandas y elementos visuales cuando sea posible.
- Respeta el comportamiento de las series temporales.
- No introduzcas repainting ni acceso a datos futuros que no existiera originalmente.
- Sustituye las funciones incompatibles por implementaciones equivalentes.
- No inventes funciones inexistentes.
- No utilices dependencias externas.
- Devuelve el código completo listo para pegar y ejecutar en PineTS.
- Si alguna funcionalidad no puede reproducirse fielmente, indícalo expresamente.

Versión de PineTS:
[INSERTAR AUTOMÁTICAMENTE]

Error de ejecución:
[INSERTAR AUTOMÁTICAMENTE]

Código original:
[INSERTAR AUTOMÁTICAMENTE]`;

const MARKER = '[INSERTAR AUTOMÁTICAMENTE]';
export const NO_ERROR_TEXT = 'No se registró ningún error de ejecución (el script todavía no se ejecutó en Outliners Charts).';

export function buildAiPrompt(source: string, error: string | null): string {
    const values = [VERSIONS.pinets, error?.trim() || NO_ERROR_TEXT, source.replace(/\s+$/, '')];
    let i = 0;
    // A function replacer: inserted text is never interpreted ($& etc. stay literal).
    return AI_PROMPT_TEMPLATE.replace(/\[INSERTAR AUTOMÁTICAMENTE\]/g, () => values[i++] ?? MARKER);
}

export async function copyAiPrompt(source: string, error: string | null): Promise<boolean> {
    return copyText(buildAiPrompt(source, error));
}

export const AI_LINKS = {
    chatgpt: 'https://chatgpt.com/',
    claude: 'https://claude.ai/new',
} as const;
