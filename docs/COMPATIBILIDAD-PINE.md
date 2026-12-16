# Compatibilidad con Pine Script — informe basado en pruebas

**Motor**: PineTS 0.13.1 (LuxAlgo, AGPL-3.0) a través de vela-pinets 0.3.6, sin modificar.
**Fecha de las pruebas**: 16/12/2026 · Windows 10 · Google Chrome 159 · datos reales de Binance y
datos macro oficiales.

Outliners Charts **no** es compatible al 100 % con TradingView. Ejecuta lo que PineTS 0.13.1
soporta; cuando un script usa algo que PineTS no tiene, muestra el error real del motor y ofrece
**Adaptar con IA**. Nada de lo que aparece abajo como «funciona» se supuso: salió de las pruebas
automáticas (`tests/app.spec.ts`) o de ejecutar los ejemplos incluidos.

## Cómo se elige el modo

| Modo | Qué acepta | Cómo se ejecuta |
|---|---|---|
| **Pine Script** | Código que empieza con `//@version=5` o `//@version=6` | PineTS lo transpila y lo ejecuta en un worker aislado |
| **PineTS (JavaScript)** | Una función `($) => { … }` con la sintaxis de PineTS | Solo con tu permiso explícito (ver Seguridad) |

PineTS 0.13.1 —la versión publicada en npm— **no tiene la opción `sourceMode`** (existe en el
código de la rama 0.14.0, que aún no se publicó). En 0.13.1 el motor distingue por contenido: un
texto con `//@version=` es Pine; cualquier otro texto se trata como JavaScript de PineTS. Por eso la
app exige elegir el modo y lo valida antes de ejecutar: Pine sin `//@version` o JavaScript con
`//@version` se rechazan con un mensaje claro, sin intentar adivinar.

## Resultados de las pruebas

| # | Prueba | Resultado |
|---|---|---|
| 12 | Crear un indicador v6 desde cero en el editor (`input.int`, `ta.hma`, color condicional) | ✅ Funciona |
| 13 | Pegar un oscilador v5 de estilo comunitario (`ta.stdev`, `ta.tr(true)`, `ta.linreg`, `math.avg`, `nz`, `plot.style_histogram`, `plot.style_cross`, `hline`, `alertcondition`) | ✅ Funciona |
| 14 | Pegar un indicador v6 (`input.source`, `fill` entre plots, `plotshape`, `var int` + `+=`, `display.data_window`) | ✅ Funciona; el contador `var` acumula |
| 15 | `overlay=true` | ✅ Se dibuja sobre el precio |
| 16 | `overlay=false` | ✅ Se dibuja en un panel propio |
| 17 | Inputs `int`, `float`, `bool`, `color`, `string` con `options`, `source` | ✅ La app lee el esquema, cambia valores y el resultado se recalcula **exacto** (SMA/EMA vs. referencia, error relativo < 1e-9) |
| 18 | `request.security(syminfo.tickerid, "D", close[1], lookahead=barmerge.lookahead_on)` en 4h | ✅ **Coincide exactamente** con los cierres diarios de la API de Binance (más de 100 velas de los últimos 25 días, 0 diferencias) |
| 19 | Error de sintaxis intencional | ✅ Error real del transpilador con línea y columna, subrayado en el editor |
| 26 | Función inexistente (`ta.foobarbaz`) | ✅ Error real del motor («is not a function») + prompt «Adaptar con IA» con versión, error y código |
| 24 | `ta.sma`, `ta.ema`, `ta.rsi` de PineTS contra una implementación independiente (2850 velas reales) | ✅ Diferencia máxima: SMA 2,8e-10 · EMA 5,8e-11 · RSI 5,0e-11 |
| 25 | Modo JavaScript (permiso, aislamiento, bloqueo de red) | ✅ Pide permiso; cancelar no ejecuta; `fetch` queda bloqueado; un script correcto coincide con la SMA de referencia (< 1e-6) |
| 28 | `strategy()` con `strategy.entry`/`strategy.close`, capital inicial, tamaño % del capital, comisión % | ✅ Operaciones, P&L, drawdown, comisiones y curva de capital del motor |
| 36 | Dibujos desde Pine: `label.new` (con `max_labels_count`), `line.new`, `box.new`, `ta.pivothigh`/`ta.pivotlow`, `bar_index[5]`, `var line` | ✅ Se dibujan 50 etiquetas (el límite), 1 línea y 1 caja; con los ticks en vivo la línea y la caja de la última vela se reemplazan, no se acumulan |
| 36 | `array.new_float`/`push`/`shift`/`size`/`avg`, función propia `f(x, n) =>`, `ta.vwap`, `ta.cci`, `ta.mfi` | ✅ Funciona. Contra la referencia (2799 velas): promedio del array = SMA 20 (dif. máx. 2,8e-10); `f` = SMA 10 − EMA 10 (2,9e-10) |
| 36 | v6: `switch` como expresión con declaraciones tipadas (`float v = switch …`, `bool`), `input.string` con `options`, `ta.mom` | ✅ Funciona; el resultado coincide con el RSI de referencia (5,0e-11) y la serie `bool` sin errores |
| 38 | `request.security("ECONOMICS:USGDP", …)` y `"TVC:DXY"`, junto a `"BINANCE:ETHUSDT"` | ⚠️ Las series que la app no tiene quedan vacías (todo `na`, sin error del motor). Al ejecutar, la consola lo avisa con la lista de símbolos; un símbolo que solo aparece en un comentario no se lista. La serie de Binance sí tiene datos |
| 38 | Valores de cientos de billones (`close * 2.9e9`) | ✅ Se dibujan; el eje de precios los muestra compactos («123,5 B») y la leyenda con todas las cifras |
| 39 | M2 global como en TradingView: 21 `request.security("ECONOMICS:XXM2*FX_IDC:XXXUSD", timeframe.period, close)` sumados, `ECONOMICS:FIM2/FX_IDC:USDFIM`, una operación con paréntesis y números, y `label.new` en la última vela | ✅ Valor en todas las velas (123,73 billones de USD el 16/12/2026); las operaciones coinciden con las series publicadas (error relativo < 1e-9) y `ECONOMICS:USM2` con la serie M2SL de FRED. La consola nombra las series aproximadas (ver [DATOS-MACRO.md](DATOS-MACRO.md)) |

Indicadores nativos de Vela en la misma verificación (prueba 24): SMA, EMA y RSI coinciden con la
referencia dentro del redondeo que muestran (2 decimales): diferencias 0,003 · 0,0008 · 0,0026.

### Ejemplos incluidos (todos se ejecutan sin errores)

Los 11 scripts de «Mis indicadores» usan además: `ta.supertrend`, `ta.bb`, `ta.atr`, `ta.macd`,
`ta.crossover`/`ta.crossunder`, `ta.highest`/`ta.lowest` con `[1]`, `bgcolor`, `barcolor`,
`plot.style_linebr`, `plot.style_columns`, `plot.style_stepline`, `plotshape` con texto
(`shape.labelup`/`shape.labeldown`, las señales de ejemplo), `table.new` + `table.cell` con
`str.tostring(x, "#.##")`, `barstate.islast`, `input.timeframe`, `request.security` y `strategy.*`.
Que un script use solo funciones de esta lista no garantiza que funcione: cada combinación nueva
hay que probarla.

## Lo que no funciona o funciona distinto (observado)

- **`fill()` entre dos `hline()`** no dibuja nada (el `fill` entre dos `plot` sí funciona). El
  ejemplo de RSI usa `bgcolor` en su lugar.
- **`library()`** no está soportado: la app lo rechaza con un mensaje.
- **`request.security` con datos que la app no tiene**: hay datos de Binance, Coinbase y
  Hyperliquid, el M2 de 21 economías (`ECONOMICS:XXM2`) y tipos de cambio diarios (`FX:`,
  `FX_IDC:`), también combinados con `+ - * /` ([DATOS-MACRO.md](DATOS-MACRO.md)). Otros datos
  macro (PIB, tasas: `ECONOMICS:USGDP`…), `TVC:` (DXY, índices), `CBOE:`, etc. devuelven `na` sin
  error, así que lo que depende de ellos no se dibuja. La app avisa al ejecutar (consola del editor,
  o aviso emergente desde «Mis indicadores»). Un prefijo desconocido con un par que existe en
  Binance (`BYBIT:BTCUSDT`) recibe los datos de Binance. Las operaciones entre pares de exchanges
  (`BINANCE:BTCUSDT/BINANCE:ETHUSDT`) no se calculan, y la app también lo avisa. Los mercados HIP-3
  (`HYPERLIQUID:xyz:GOLD`) se abren en el gráfico, pero `request.security` no los obtiene.
- **PineTS recorta el símbolo de `request.security`** en el segundo «:» (`ECONOMICS:EUM2*FX:EURUSD`
  llegaría como `EUM2*FX`). Para los símbolos macro la app lo evita sin modificar PineTS: los pasa
  al motor con «~» en lugar de «:» y se los devuelve completos al proveedor de datos.
- **Funciones que PineTS 0.13.1 no implementa** → error «… is not a function». Es el caso típico de
  scripts públicos grandes; para eso está «Adaptar con IA».
- **Modo JavaScript**: PineTS 0.13.1 no extrae los inputs de un script JS, así que sus parámetros
  no se pueden editar desde la interfaz (se cambian en el código). El `overlay` declarado en
  `indicator(…, { overlay: true })` se respeta porque la app lo lee del código y lo pasa al gráfico.
- **Alertas de `alertcondition`/`alert()`**: el motor las emite en tiempo real; la app las puede
  notificar (opción en el panel de alertas), pero esto no se verificó con una prueba automática
  porque depende de que la condición ocurra en vivo.
- **Estrategias**: las métricas son las del emulador de PineTS; pueden diferir de las de
  TradingView (modelo de ejecución, slippage, etc.).

## Seguridad del modo JavaScript

- Se ejecuta solo tras aceptar un aviso, por código exacto (un hash SHA-256): si el código cambia,
  se vuelve a pedir permiso. Los permisos no se exportan en las copias de seguridad.
- Corre en un worker dentro de un iframe aislado (`sandbox="allow-scripts"`, origen opaco) con una
  política CSP sin red (`connect-src 'none'`). Además se eliminan `fetch`, `XMLHttpRequest`,
  `WebSocket`, `EventSource`, `importScripts`, `indexedDB`, `caches` y similares. No puede leer el
  almacenamiento de la app, cookies ni credenciales.
- «Detener» corta la ejecución; si el worker deja de responder más de 25 s, se detiene solo.
- El modo Pine usa el mismo aislamiento.
