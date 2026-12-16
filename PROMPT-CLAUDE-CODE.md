# Construye tu propia versión con Claude Code

Si no quieres usar el código de este repositorio, puedes pedirle a **Claude Code** que construya
desde cero una plataforma equivalente con el prompt de abajo. Resume lo que pedimos para Outliners
Charts y agrega lo que aprendimos en el camino: las versiones que funcionan juntas, las fuentes de
datos que sirven y los errores que ya resolvimos, para que no tengas que descubrirlos de nuevo.

## Antes de empezar

- **Claude Code** instalado (terminal, extensión de VS Code o app de escritorio).
- **Node.js** en su versión LTS desde <https://nodejs.org> (mínimo 20.19 o 22.12).
- **Google Chrome**, para las pruebas automáticas.
- Se probó en Windows 10. En macOS y Linux debería funcionar, salvo el archivo `INICIAR.bat`.

## Cómo usarlo

1. Crea una carpeta vacía (por ejemplo, `MiCharts`) y abre Claude Code en ella.
2. Copia el prompt completo (botón de copiar del recuadro), cambia el nombre de la app en la primera
   línea si quieres, y pégalo.
3. Deja que trabaje. Es un proyecto grande: instala dependencias, programa, abre el navegador y
   corre pruebas, así que puede llevar varias horas y usar bastante de tu plan. Si se detiene,
   escríbele «sigue»; si ves un error, pégaselo.
4. Al terminar, abre `INICIAR.bat` (o `npm run dev`) y entra a <http://localhost:5173>.

El resultado no va a ser idéntico a Outliners Charts: Claude toma sus propias decisiones. Las
versiones y fuentes de datos del prompt son las que funcionaron en diciembre de 2026; si alguna
cambió, Claude debería detectarlo en las pruebas y adaptarse.

## El prompt

````text
NOMBRE DE LA APP: «Mi Charts» (si me das otro nombre o un logo SVG, usa esos).

# MISIÓN: CONSTRUIR MI PROPIO TRADINGVIEW GRATUITO Y LOCAL, EN ESTA SESIÓN

Actúa como un ingeniero de software senior especializado en plataformas financieras, gráficos
interactivos y Pine Script. Construye una plataforma personal de análisis técnico que reemplace a
TradingView en lo esencial, para uso personal y sin fines comerciales. Construye, ejecuta, prueba,
corrige y entrega en esta misma sesión. No me entregues un plan: toma las decisiones técnicas tú solo.

## 0. Reglas que no se negocian

- Nada de datos inventados ni precios simulados. Si un dato no existe, la serie queda vacía y la app
  lo avisa.
- Sin APIs de pago, sin claves de API y sin cuentas. Nada de APIs privadas de TradingView ni de
  métodos que eludan restricciones de acceso.
- No inventes APIs: antes de usar un método, compruébalo en los tipos (.d.ts), la documentación o el
  código de la versión instalada.
- No construyas desde cero lo que ya existe: motor de gráficos, compilador de Pine, indicadores ni
  herramientas de dibujo.
- No modifiques node_modules. Si una dependencia falla, resuélvelo desde tu código (envoltorios,
  opciones de configuración).
- Nunca digas que algo funciona sin haberlo comprobado. En los informes, distingue lo probado, lo
  nativo sin prueba propia y lo que no está.
- Licencias: PineTS y vela-pinets son AGPL-3.0, así que el proyecto es AGPL-3.0-only. Vela
  (Apache-2.0) exige una atribución visible en cada gráfico: no ocultes su marca de agua.

## 1. Tecnología (versiones probadas juntas en diciembre de 2026)

- @luxalgo/vela 0.11.3: motor de gráficos. Usa VelaWorkspace como base: ya trae barras de
  herramientas, indicadores, dibujos, búsqueda de símbolos, temas y persistencia.
- @luxalgo/vela-pinets 0.3.6: PineWorkerEngine, que ejecuta Pine fuera del hilo principal.
- pinets 0.13.1: transpilador y motor de Pine Script.
- monaco-editor 0.58.0, vite 8.4.4, typescript 5.9.3, @playwright/test 1.66.0.
- Fija versiones exactas en package.json. Node.js 20.19+ o 22.12+ (lo exige Vite 8).
- Antes de programar, lee la documentación y las «skills» para agentes de
  https://github.com/LuxAlgo/Vela (carpetas docs y skills), https://github.com/LuxAlgo/PineTS y
  https://github.com/LuxAlgo/Vela-pinets.
- TypeScript + Vite, sin React. Sin Docker, bases de datos, login, pagos ni IA integrada. El único
  servidor es el de Vite.

## 2. Interfaz

- Todo en español: el paquete en español de Vela, los textos que Vela deje en inglés traducidos por
  ti, y el idioma español de Monaco (import 'monaco-editor/nls/lang/es' ANTES de importar
  monaco-editor).
- Tema oscuro por defecto y claro opcional. El gráfico ocupa casi toda la pantalla: barra superior,
  herramientas de dibujo a la izquierda, lista de seguimiento a la derecha y editor Pine abajo
  (altura ajustable, maximizable y ocultable).
- Identidad propia, sin logos de TradingView. El logo (o el nombre en texto) va en la barra
  superior, la pantalla de carga, el favicon y la marca de agua del gráfico, encima del nombre del
  símbolo, con el color del tema. Debe verse también en la captura PNG: dibújalo como SVG en línea
  dentro del elemento .vela-watermark.
- Íconos de las barras grandes y claros, como en TradingView.
- Valores enormes (cientos de billones) compactos en el eje de precios («123,5 B») y con todas las
  cifras en la leyenda.

## 3. Gráfico y temporalidades

- Todo lo nativo de Vela: velas, Heikin Ashi, barras, línea, área, línea base y demás; escala
  lineal, logarítmica y porcentual; zoom, cruz, OHLC, volumen, cuenta regresiva, comparar símbolos,
  captura, pantalla completa y multi-gráfico con sincronización.
- 15 temporalidades: 1m 3m 5m 15m 30m 1h 2h 4h 6h 8h 12h 1D 3D 1S 1M. Vela 0.11.3 no trae 3D:
  ármala con velas diarias, alineadas como las de Binance (cada apertura cae en 1 día módulo 3 días
  desde el epoch), y verifícala contra GET /api/v3/klines?interval=3d.
- Historial progresivo: al llegar a la vela más antigua se carga más, hasta 20 000 velas.

## 4. Datos de mercado (sin claves)

- Binance spot y perpetuos (…USDT.P), Coinbase y Hyperliquid, incluidos sus mercados HIP-3 (oro,
  plata, petróleo, índices, EUR/USD, acciones). Bybit, OKX y Kraken solo si es rápido.
- Arranca en BTC/USDT 4h. Lista inicial: BTC, ETH, SOL, BNB, XRP, HYPE, ZEC, DOGE, LINK, AVAX,
  ADA, TRX, SUI, BCH, DOT, LTC, NEAR, AAVE, PEPE y ENA. Comprueba que cada par opere (TON/USDT
  está detenido en Binance).
- Tiempo real por WebSocket con reconexión, espera creciente ante errores y estado visible: En vivo,
  Retrasado (90 s sin velas) o Sin conexión. Spot y perpetuos diferenciados en la lista.
- Binance dejó de enviar datos por la ruta de WebSocket de futuros que abre Vela 0.11.3
  (wss://fstream.binance.com/ws). La que funciona es wss://fstream.binance.com/market/ws. Corrígelo
  con un envoltorio del proveedor, sin tocar Vela.
- Binance solo envía el mini-ticker cuando hay operaciones: al suscribir un par, lee su precio por
  REST para que los pares tranquilos no queden sin precio.

## 5. Dibujos e indicadores

- Todas las herramientas de dibujo nativas de Vela, con imán, bloqueo, duplicar, deshacer, ocultar y
  borrar todo.
- Todo el catálogo nativo de indicadores, con buscador por nombre y siglas (RSI, MACD, VWAP…),
  categorías y favoritos; parámetros, colores y varias instancias, sin límites artificiales. Si una
  media pedida (WMA, HMA, VWMA, DEMA, TEMA, ALMA, KAMA) es un tipo dentro de la «Media móvil» nativa,
  ofrécela ya configurada.

## 6. Pine Script (lo más importante)

- Editor Monaco con resaltado de Pine, autocompletado, números de línea, buscar y reemplazar y
  deshacer. Botones: Nuevo, Abrir, Guardar (Ctrl+S), Duplicar, Renombrar, Importar y Exportar
  .pine/.js, Ejecutar (Ctrl+Enter), Agregar al gráfico, Actualizar indicador, Eliminar del gráfico
  y Detener.
- Quiero copiar un indicador público de TradingView, pegarlo y verlo en el gráfico. Hay dos modos
  explícitos: Pine Script (código con //@version=5 o 6) y PineTS (JavaScript). PineTS 0.13.1 no
  tiene la opción sourceMode: distingue por contenido (con //@version= es Pine). Valida el modo antes
  de ejecutar y rechaza las combinaciones incorrectas con un mensaje claro.
- El modo JavaScript corre solo con permiso explícito del usuario y aislado. Usa el worker OFICIAL de
  vela-pinets, sin modificarlo, dentro de un iframe con sandbox="allow-scripts" (sin
  allow-same-origin) y CSP connect-src 'none', a través de la opción createWorker de
  PineWorkerEngine. Debe poder detenerse.
- overlay=true se dibuja sobre el precio y overlay=false en un panel propio. Los inputs se editan
  desde la configuración y todo se recalcula al cambiar de símbolo o temporalidad.
- Muestra el error real, con línea y subrayado en el editor. Nunca simules resultados ni cambies el
  código del usuario en silencio.
- Botón «Adaptar con IA»: cuando un script falla, copia al portapapeles un prompt con el código
  completo, el error real, la versión instalada de PineTS (léela del paquete instalado, no la
  escribas a mano), documentación relevante e instrucciones para conservar el comportamiento. Suma
  botones para abrir ChatGPT y Claude. La app no llama a ninguna IA.
- Si un script pide datos que la app no tiene (TVC:DXY, ECONOMICS:USGDP…), PineTS devuelve na sin
  error y el panel queda vacío sin explicación. Detecta esos símbolos en request.security y avisa en
  la consola del editor cuáles faltan.
- Documenta, sin esconderlas, las limitaciones de PineTS 0.13.1: fill() entre dos hline() no dibuja
  (usa bgcolor en los ejemplos), library() no está soportado y algunas funciones no existen («… is
  not a function»).

## 7. Biblioteca, lista, alertas, replay, estrategias y guardado

- «Mis indicadores»: biblioteca local con nombre, descripción, categoría, fechas, favoritos,
  buscador, editar, duplicar, eliminar, importar y exportar. Incluye ejemplos ORIGINALES (no copies
  scripts de terceros): EMA 20/50/200, cruce de medias, RSI, MACD v6, Bollinger, rupturas,
  tendencia, multi-temporalidad, una estrategia, un ejemplo en JavaScript y un demo vistoso con
  medias, bandas coloreadas y señales de compra y venta marcadas como ejemplo.
- Lista de seguimiento: precios y % en vivo, agregar y quitar, ordenar, favoritos, listas propias y
  clic para abrir el símbolo.
- Alertas de precio (cruza, por encima, por debajo; una vez o cada vez), con notificaciones del
  sistema e historial, más las de alertcondition/alert(). Aclara que solo funcionan con la app
  abierta.
- Bar Replay sin datos futuros.
- Probador de estrategias con las métricas que calcula PineTS (no inventes métricas propias), la
  curva de capital y la lista de operaciones.
- Autoguardado de todo (símbolo, temporalidad, indicadores, scripts, dibujos, listas, tema y layout)
  y copia de seguridad en JSON (exportar e importar). Cuidado: Vela guarda su estado en beforeunload
  y pisa lo que escribas antes de recargar. Aplica la importación y el «restablecer todo» al
  arrancar, antes de que Vela cargue.
- El almacenamiento del navegador es por origen: usa siempre http://localhost:5173.

## 8. Datos macro oficiales para los scripts de «M2 global»

Quiero pegar los scripts públicos de M2 global de TradingView (por ejemplo, el de MigueFinance), que
suman request.security("ECONOMICS:XXM2*FX_IDC:XXXUSD", timeframe.period, close) de unas 21
economías, y ver un valor real. En diciembre de 2026 TradingView mostraba unos 123 billones de USD.

- Crea un plugin de Vite (corre con npm run dev y con preview) que descargue series oficiales,
  gratuitas y sin claves, y las sirva en /api/macro/... Guárdalas en disco (node_modules/.cache/…)
  y renuévalas cada 6 a 12 horas. Sirve la copia vieja mientras renuevas y avisa si una fuente
  falla. Junta todos los problemas en un solo aviso, porque Vela muestra un aviso por vez.
- Registra en Vela proveedores ECONOMICS:, FX: y FX_IDC: que acepten operaciones + - * / con
  paréntesis y números. Cada valor va fechado al inicio de su período, en unidades de la moneda, y
  se repite hacia adelante en cualquier temporalidad.
- Fuentes que funcionaron (diciembre de 2026):
  - USM2: FRED M2SL (CSV público fredgraph.csv?id=…; la API de FRED con clave no hace falta).
  - EUM2: BCE, data-api.ecb.europa.eu, BSI M.U2.Y.V.M20.X.1.U2.2300.Z01.E.
  - CNM2: Banco Popular de China vía Eastmoney (datacenter-web.eastmoney.com, reporte
    RPT_ECONOMY_CURRENCY_SUPPLY). La oficina de estadística de China rechazó las descargas.
  - JPM2: Banco de Japón, API stat-search, base MD02, serie MAM1NAM2M2MO.
  - GBM2: Banco de Inglaterra, IADB, serie LPMVWYH.
  - CAM2: Banco de Canadá, Valet, serie V41552796.
  - CHM2: Banco Nacional Suizo, cubo snbmonagg, filas B / GM2.
  - RUM2: Banco de Rusia, dataservice publicationId=5 y datasetId=7, total («Всего»). Cada saldo
    viene fechado el día 1 del mes siguiente.
  - TWM2: Banco Central de Taiwán, EF15M01.csv, columna «M2 - 原始值». Pídelo con Accept */* y
    reintenta: llegó a responder 406.
  - HKM2: Autoridad Monetaria de Hong Kong, API money/supply-adjusted, campo m2_total.
  - SGM2: SingStat, tablas M920281 (hasta junio de 2021) y M701111 (desde julio de 2021), fila M2.
  - BRM2: Banco Central do Brasil, SGS serie 27810.
  - Aproximaciones, porque no hay fuente sin clave con el M2 exacto:
    - NZ, CO, MX, AE, TR y ZA: dinero amplio del FMI (api.imf.org, MFS_MA, BM_MAI).
    - PH: lo mismo, hasta 2023-09.
    - IN: M1 de la OCDE en FRED (MANMM101INM189S), hasta 2023-10.
    - FI: depósitos L21 + L22 + L23 del BCE, sin el efectivo.

    Dilo en la consola del editor al ejecutar.
  - Divisas:
    - FRED H.10 (series DEX…).
    - Tipos de referencia del BCE cruzados con EUR/USD, para PHP, TRY, IDR y similares.
    - RUB: Banco de Rusia (XML_dynamic, R01235).
    - COP: TRM en datos.gov.co (32sa-8pi3).
    - AED: paridad fija de 3,6725 por USD.
    - FIM: 5,94573 por EUR.
- La API del BCE es lenta: limita los pedidos a 2 simultáneos por servidor y reintenta.
- TRAMPA CLAVE: PineTS 0.13.1 recorta el símbolo de request.security en el segundo «:», así que
  "ECONOMICS:EUM2*FX:EURUSD" llega como "EUM2*FX". Sin tocar PineTS, en el relay hacia el worker
  reemplaza «:» por «~» en los textos macro del código y restáuralo en los pedidos fetchSeries que
  vuelven del worker.

## 9. Pruebas obligatorias (Playwright con el Chrome instalado y datos reales)

No des nada por terminado porque compila. Como mínimo, prueba:

- Que la app abre sin errores y que BTC/USDT trae datos reales (cierres iguales a la API REST de
  Binance).
- El cambio a ETH y SOL, las 15 temporalidades (3D igual a la de Binance) y las velas en vivo de spot
  y perpetuos.
- 10 o más indicadores a la vez, cambiar una EMA, y RSI y MACD en panel propio.
- Línea de tendencia y Fibonacci: dibujar, mover, bloquear, duplicar, eliminar y deshacer.
- Pine:
  - un indicador v6 desde cero, y pegar un v5 y un v6;
  - overlay true y false, e inputs;
  - request.security con otra temporalidad, comparado con los cierres diarios de Binance;
  - un error de sintaxis con su línea, y una función inexistente con «Adaptar con IA»;
  - label, line, box, arrays y switch;
  - el modo JavaScript: pide permiso y bloquea la red.
- Guardar un script, recargar y comprobar que todo sigue; exportar e importar la copia.
- Alertas, Bar Replay sin datos futuros, una estrategia, la lista de seguimiento, el multi-gráfico,
  Coinbase, Hyperliquid y HIP-3, los temas y el historial progresivo.
- El aviso de datos faltantes y los valores enormes compactos.
- Un M2 global con las 21 economías que tenga valor en todas las velas, con ECONOMICS:USM2 igual a
  FRED.
- SMA, EMA y RSI comparados numéricamente con una implementación independiente sobre las mismas
  velas.

No edites src/ mientras corre la suite: las recargas de Vite rompen las pruebas en curso. Separa
las pruebas aprobadas, las fallidas y lo que no está soportado. No inventes resultados.

## 10. Entrega

- INICIAR.bat para Windows: que verifique Node.js, instale las dependencias la primera vez y abra
  http://localhost:5173. También debe funcionar con npm install y npm run dev.
- Un README sencillo y estos documentos:
  - docs/INFORME-FUNCIONALIDADES.md: qué funciona y cómo se comprobó.
  - docs/COMPATIBILIDAD-PINE.md: basado en las pruebas.
  - docs/DATOS-MACRO.md: fuentes y aproximaciones.
  - docs/LICENCIAS.md.
- Deja la app corriendo y dime qué no pudiste hacer y por qué.

Prioridad absoluta: GRÁFICOS REALES + DIBUJOS + INDICADORES NATIVOS + PINE SCRIPT ORIGINAL + GUARDADO
LOCAL. Después, lo demás. Aplica el 80/20 y no persigas la paridad total con TradingView.
````
