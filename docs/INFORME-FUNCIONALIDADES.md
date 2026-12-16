# Informe de funcionalidades

**Outliners Charts 1.0.0** · 16/12/2026 · Windows 10 · Google Chrome 159 · Node 24.13.0 · datos
reales de Binance, Coinbase y Hyperliquid, y datos macro oficiales.

Este informe dice qué hace la app y **cómo se comprobó** cada cosa. Hay tres niveles:

- **Prueba N**: lo verifica la prueba automática N de `tests/app.spec.ts` (Playwright con Chrome
  y datos reales). Se repite con `npm run test:e2e`.
- **Sondeo**: se comprobó en el navegador durante el desarrollo, pero no forma parte de la suite.
- **Nativo de Vela**: lo trae el motor de gráficos y está a la vista, pero no tiene una prueba propia.

**Resultado de la última pasada completa (16/12/2026):** 39 de 39 pruebas aprobadas en 5,0 minutos, sin reintentos. Las pasadas anteriores fallaron por errores de las propias pruebas y por los errores de la app que se describen más abajo; todos están corregidos.

## Gráfico

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Velas, Heikin Ashi, línea, barras y área (más línea con marcadores, escalonada, línea base y columnas) | ✅ | Prueba 33 |
| Zoom, desplazamiento por el historial, cruz, autoescala | ✅ | Nativo de Vela; el desplazamiento se usa en la prueba 35 |
| Leyenda OHLC y ventana de datos | ✅ | Pruebas 07 y 24 (leen los valores de la ventana de datos) |
| Volumen | ✅ | Viene agregado de inicio (visible en la captura del README) |
| Cuenta regresiva de la vela y línea del último precio | ✅ | Sondeo (visibles junto al eje de precios) |
| Escala lineal, logarítmica y porcentual | 🟡 | Nativo de Vela (botones en el eje); sin prueba propia |
| Valores enormes (por ejemplo, la suma del M2 mundial: cientos de billones) | ✅ | Prueba 38: el eje de precios, de ancho fijo, los muestra compactos («123,5 B») en lugar de cortarlos; la leyenda y la ventana de datos muestran todas las cifras («123.841.078.000.000,00»). Los precios normales no cambian |
| Comparar símbolos | 🟡 | Nativo de Vela (botón «Comparar o agregar símbolo»); sin prueba propia |
| Captura de pantalla | ✅ | Sondeo: el botón «Descargar captura» descarga un PNG |
| Pantalla completa | 🟡 | Nativo de Vela; sin prueba propia |
| Multi-gráfico (1, 2 horizontal, 2 vertical, 4) con sincronización | ✅ | Prueba 31: 2 paneles y sincronización de símbolo. La sincronización de vista, cruz, temporalidad, dibujos y estilo es una opción nativa sin prueba propia |

## Temporalidades

| Función | Estado | Cómo se comprobó |
|---|---|---|
| 1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 6h, 8h, 12h, 1D, 3D, 1S, 1M | ✅ | Prueba 04: las 15 se eligen desde el menú y cargan datos |
| 3D | ✅ | Ningún proveedor de Vela la trae; la app la arma con velas diarias. Sondeo: las velas de 3 días cerradas son idénticas a las de 3 días de Binance |

## Datos de mercado

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Arranca en BTC/USDT 4h con datos reales | ✅ | Prueba 02: los cierres coinciden exactamente con la API REST de Binance |
| Tiempo real por WebSocket (spot) | ✅ | Prueba 05 |
| Perpetuos de Binance (`…USDT.P`) en vivo | ✅ | Prueba 37: velas en vivo en menos de 10 s y precio igual al de la API de futuros (±0,5 %) |
| Coinbase, Hyperliquid y mercados HIP-3 | ✅ | Prueba 32 (carga). Sondeo: llegan velas en vivo de Coinbase BTC-USD, Hyperliquid HYPE y xyz:GOLD |
| S&P 500, Nasdaq 100, DXY, oro, plata, WTI, EUR/USD, AAPL, NVDA, TSLA, MSTR | ✅ | Sondeo: los 11 tienen precio en la lista «Mercados tradicionales (HIP-3)». Son precios de contratos perpetuos de Hyperliquid, no cotizaciones oficiales |
| Bybit, OKX, Kraken | ❌ | No se incluyeron (eran opcionales) |
| M2 de 21 economías y tipos de cambio diarios (`ECONOMICS:USM2`, `FX:EURUSD`, `FX_IDC:CADUSD`…), con operaciones (`ECONOMICS:EUM2*FX:EURUSD`) | ✅ | Prueba 39: un script de M2 global con las 21 economías tiene valor en todas las velas (123,73 billones de USD el 16/12/2026; TradingView mostraba unos 123), las operaciones coinciden con las series publicadas y el M2 de EE. UU. con FRED. Fuentes oficiales sin claves, guardadas en disco; 9 series son aproximaciones ([DATOS-MACRO.md](DATOS-MACRO.md)). Sondeo: también se abren como símbolo del gráfico (línea, estado «Datos macro · Oficial»), y si una fuente falla, un solo aviso emergente nombra las series afectadas |
| Otros datos macro y de otros proveedores en scripts (`ECONOMICS:USGDP`, `TVC:DXY`…) | ⚠️ | No existen en la app: esas series quedan vacías. Prueba 38: al ejecutar, la consola del editor avisa qué símbolos faltan y que no es un problema de escala (desde «Mis indicadores», con un aviso emergente) |
| Historial progresivo | ✅ | Prueba 35: al llegar a la vela más antigua se cargan más (de 3000 a más de 5000) sin alterar las ya cargadas. Tope: 20 000 velas. El botón de rango «Todo» muestra todo el historial |
| Buscador de pares | ✅ | Prueba 03 (buscador de símbolos) y prueba 30 (agregar a la lista) |
| Spot y perpetuos diferenciados | ✅ | La lista muestra «Binance» o «Binance Perp» bajo cada símbolo |
| Estado de la conexión visible | ✅ | Prueba 05 («En vivo»). Muestra «Retrasado» si pasan 90 s sin velas y «Sin conexión» si se corta |
| Reconexión automática | ✅ | Sondeo: sin red pasa a «Sin conexión»; al volver la red, las velas en vivo vuelven en unos 7 s |
| Límites de solicitudes | ✅ | La lista reconecta con espera creciente (hasta 30 s) y consulta Hyperliquid cada 5 s, con espera creciente ante errores. Las solicitudes del gráfico las maneja Vela |
| Caché persistente de velas | ❌ | No se agregó: cada apertura vuelve a pedir el historial a la API pública |

## Dibujos

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Línea de tendencia y Fibonacci desde la barra de herramientas | ✅ | Pruebas 09 y 10 |
| Mover, cambiar estilo, bloquear, duplicar, eliminar (tecla Supr), deshacer y borrar todo | ✅ | Prueba 11 |
| Se guardan con el gráfico | ✅ | Prueba 21 |
| Resto de herramientas de Vela: patrones, mediciones, formas, texto, íconos, posiciones largas y cortas, perfil de volumen de rango fijo | 🟡 | Nativas; sin prueba propia |
| Imán, ocultar todos | 🟡 | Nativos; sin prueba propia |

## Indicadores

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Catálogo nativo de Vela (108) con buscador por nombre o sigla, categorías y favoritos | ✅ | Prueba 06: 12 indicadores a la vez desde el buscador |
| Lista de referencia: SMA, EMA, WMA, RMA, HMA, VWMA, DEMA, TEMA, ALMA, KAMA, Supertrend, Ichimoku, PSAR, ADX, DMI, Aroon, Pivots, Donchian, RSI, MACD, Stoch, StochRSI, CCI, Momentum, ROC, Williams %R, UO, AO, TRIX, BB, BBW, ATR, Keltner, HV, StdDev, Volume, VWAP, OBV, MFI, A/D, CMF, Volume Profile, VRVP | ✅ | Todos aparecen en el buscador. WMA, HMA, VWMA, DEMA, TEMA, ALMA y KAMA son la «Media móvil» nativa con su tipo ya elegido. «Volume Profile» es la herramienta de dibujo de rango fijo y VRVP es el indicador de rango visible |
| Cambiar parámetros y recálculo | ✅ | Prueba 07: EMA de 20 a 50, valor contra la referencia |
| Indicadores en panel propio | ✅ | Prueba 08 (RSI y MACD) |
| Valores correctos | ✅ | Prueba 24: SMA, EMA y RSI contra una implementación independiente (dentro del redondeo a 2 decimales que muestra Vela) |
| Colores, ocultar, eliminar y varias instancias | 🟡 | Diálogo nativo de Vela; la prueba 06 agrega varias instancias |

## Editor Pine y ejecución

Detalle de compatibilidad: [COMPATIBILIDAD-PINE.md](COMPATIBILIDAD-PINE.md).

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Editor Monaco con resaltado de Pine, números de línea, autocompletado, sangría, buscar y reemplazar (Ctrl+F / Ctrl+H), deshacer y rehacer | ✅ | La prueba 12 escribe un script con el teclado; el resto es nativo de Monaco |
| Editor en español (buscar y reemplazar, menú contextual, paleta de comandos, sugerencias) | ✅ | Paquete de idioma español de Monaco. Sondeo: «Buscar», «Alternar reemplazar», «Coincidir mayúsculas y minúsculas», «Cortar», «Copiar», «Pegar», «Paleta de comandos» |
| Nuevo, Abrir, Guardar (Ctrl+S), Duplicar, Renombrar, Importar y Exportar `.pine` / `.js` | ✅ | Guardar: prueba 20. El resto, sin prueba propia |
| Ejecutar (Ctrl+Enter), Agregar al gráfico, Actualizar indicador, Eliminar del gráfico, Detener | ✅ | Pruebas 12 a 19 |
| Pine v5 y v6 pegados, `overlay`, inputs, `request.security` | ✅ | Pruebas 13 a 18 |
| `label.new`, `line.new`, `box.new`, arrays, funciones propias, `switch` | ✅ | Prueba 36 |
| Errores reales con línea | ✅ | Prueba 19 (subrayado en el editor) y prueba 26 (función inexistente) |
| Modo PineTS JavaScript aislado y con permiso | ✅ | Prueba 25 |
| «Adaptar con IA» (copia el prompt con versión, error y código; botones para abrir ChatGPT y Claude) | ✅ | Prueba 26 |

## Mis indicadores (biblioteca local)

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Guardar scripts con nombre, descripción, categoría y fechas | ✅ | Prueba 20 |
| Agregar al gráfico desde la biblioteca | ✅ | Prueba 28 |
| Buscar, filtrar por categoría, favoritos, editar, duplicar, exportar, importar y eliminar | ✅ | Implementado; sin prueba propia |
| 11 ejemplos originales (EMA 20/50/200, cruce de medias, RSI, MACD v6, Bollinger, rupturas, tendencia, multi-timeframe, estrategia, demo, ejemplo JavaScript) | ✅ | Todos se ejecutan sin errores (ver COMPATIBILIDAD-PINE.md) |

## Lista de seguimiento

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Precios y % en vivo | ✅ | Prueba 30 (el precio coincide con el del gráfico) y prueba 37 (perpetuos). Sondeo: los 20 pares de la lista inicial muestran precio apenas se abre el panel, también los que casi no operan |
| Clic → abre el símbolo en el gráfico | ✅ | Prueba 03 |
| Agregar y quitar símbolos | ✅ | Prueba 30 |
| Ordenar (manual, nombre, % de cambio, precio), favoritos, listas propias (crear, renombrar, borrar) | ✅ | Implementado; sin prueba propia |
| Lista inicial | ✅ | BTC, ETH, SOL, BNB, XRP, HYPE, ZEC, DOGE, LINK, AVAX, ADA, TRX, SUI, BCH, DOT, LTC, NEAR, AAVE, PEPE, ENA. TON no está porque su par en Binance está detenido |

## Alertas, Bar Replay y estrategias

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Alerta de precio (cruza, por encima, por debajo; una vez o cada vez) con historial | ✅ | Prueba 27 («por debajo»: se dispara y queda en el historial). «Cruza» y «por encima» usan el mismo mecanismo, sin prueba propia |
| Notificaciones del sistema | 🟡 | Botón «Permitir notificaciones»; sin prueba automática (el navegador de pruebas no muestra notificaciones) |
| Alertas de indicadores (`alertcondition` / `alert()`) | 🟡 | Opción en el panel de alertas; sin prueba automática |
| Funcionamiento con la app cerrada | ❌ | Las alertas se evalúan en el navegador: solo con la app abierta |
| Bar Replay sin datos futuros | ✅ | Prueba 29: los indicadores no ven velas posteriores al punto elegido; avanzar una vela y salir |
| Probador de estrategias | ✅ | Prueba 28. Muestra beneficio neto, operaciones cerradas, % ganadoras, factor de beneficio, drawdown máximo, ganancia y pérdida bruta, capital, P&L abierto, posición y comisiones pagadas; Sharpe, Sortino y «comprar y mantener» si el motor los calcula. También la curva de capital y la lista de operaciones. Todo sale del motor de PineTS; la app no calcula métricas propias |

## Persistencia e interfaz

| Función | Estado | Cómo se comprobó |
|---|---|---|
| Autoguardado: símbolo, temporalidad, indicadores, scripts, dibujos, tema y editor | ✅ | Prueba 21 (recarga la página) |
| Copia de seguridad: exportar e importar JSON | ✅ | Prueba 23. Los permisos del modo JavaScript no se exportan |
| Tema oscuro (por defecto) y claro | ✅ | Prueba 34 |
| Identidad de Outliners (brandbook 2025) | ✅ | Logo blanco sobre fondos oscuros y negro en el tema claro (prueba 34). Paleta verde de la marca, tipografía Montserrat en la interfaz, favicon y pantalla de carga con el logo vertical sobre el degradé. El gráfico mantiene una letra más angosta para que los precios entren en el eje |
| Logo de Outliners en la marca de agua del gráfico | ✅ | Sondeo: aparece tenue sobre el nombre del símbolo, en cada panel del multi-gráfico, con el color del tema (blanco en el oscuro, oscuro en el claro), y también en la captura PNG. Se oculta junto con el nombre si se desactiva la marca de agua |
| Íconos de las barras de herramientas | ✅ | Sondeo: más grandes y claros, como en TradingView (24 px en la barra de dibujo, 20 px arriba, 22 px a la derecha). La barra de dibujo se pliega y despliega bien |
| Interfaz en español | ✅ | Además del paquete en español de Vela, la app traduce 116 textos que venían sin traducir, y el editor usa el paquete en español de Monaco |
| Editor abajo con altura ajustable (arrastrando su borde), maximizable y ocultable; paneles laterales que se abren y se cierran | ✅ | Prueba 21 (el editor sigue abierto tras recargar); el ajuste de altura no tiene prueba propia |

## Errores encontrados por las pruebas y corregidos

1. **Temporalidad 3D vacía**: los proveedores de Vela 0.11.3 no la soportan. Se arma con velas
   diarias y da velas idénticas a las de Binance.
2. **Importar una copia y «Restablecer todo» se perdían**: Vela guarda su estado al cerrar la
   página y pisaba lo recién escrito. Ahora la acción se aplica al arrancar, antes de cargar nada.
3. **No se cargaba más historial al desplazarse hacia atrás**: ahora se pide más al llegar a la
   vela más antigua (prueba 35).
4. **TON/USDT sin precio**: el par está detenido en Binance. Se reemplazó por BCH/USDT.
5. **Perpetuos de Binance sin velas en vivo**: Binance dejó de enviar datos por la ruta de
   WebSocket de futuros que usa Vela 0.11.3: la conexión abre, pero no llega nada. El gráfico caía a
   consultas periódicas recién a los 15 s y la lista «Perpetuos» quedaba con precios fijos. Ahora
   ambos usan la ruta nueva (`/market/ws`), sin modificar Vela (prueba 37).
6. **Textos sin traducir y formatos**: 116 textos de Vela, el factor de beneficio y el % de la lista
   ahora usan formato en español.
7. **Indicador de M2 global «invisible»**: no era la escala. El script pedía `ECONOMICS:…` y
   `FX_IDC:…`, datos que la app no tenía; PineTS devuelve `na` sin error y el panel quedaba vacío
   sin explicación. Primero la app pasó a avisar qué símbolos faltan, y los valores de ese tamaño,
   que se cortaban en el eje de precios, ahora se muestran compactos (prueba 38). Después se
   agregaron esas series desde fuentes oficiales (prueba 39).
8. **Pares con poco movimiento sin precio en la lista**: Binance solo envía el mini-ticker cuando
   hay operaciones, y DOT/USDT quedaba con «—». Ahora se lee el precio por REST al suscribirse.
9. **Operaciones entre símbolos macro vacías**: aun con los datos disponibles, el M2 global seguía
   vacío porque PineTS 0.13.1 recorta el símbolo de `request.security` en el segundo «:»
   (`ECONOMICS:EUM2*FX:EURUSD` llegaba como `EUM2*FX`). Ahora esos símbolos viajan al motor con
   «~» y vuelven completos al pedir los datos, sin modificar PineTS (prueba 39).

## Limitaciones conocidas

- **Pine no es 100 % compatible**: corre lo que PineTS 0.13.1 soporta (detalle en
  COMPATIBILIDAD-PINE.md). En el modo JavaScript los inputs no se editan desde la interfaz.
- **«Detener»** reinicia el motor de ese modo (Pine o JavaScript): el indicador vinculado queda
  oculto y los demás scripts del mismo modo se vuelven a ejecutar desde cero.
- **Datos macro y de otros exchanges**: hay M2 de 21 economías y tipos de cambio; 9 de esas
  series son aproximaciones, y las de India y Filipinas terminan en 2023 (detalle en
  DATOS-MACRO.md). Otros datos (PIB, tasas, `TVC:`, otros exchanges) quedan vacíos; la app lo
  avisa al ejecutar. Los datos macro los descarga el servidor local que abre `INICIAR.bat`: la
  primera vez puede tardar hasta un minuto, y una copia publicada como sitio estático no los
  tendría.
- **Hyperliquid** entrega menos historial que Binance, porque su API limita la cantidad de velas.
- **HIP-3**: son precios de contratos perpetuos, con sus propios horarios; no son cotizaciones
  oficiales del índice, la acción o la materia prima.
- **Íconos**: las monedas sin logo en el servicio de íconos muestran una letra. El 404 de la
  consola es esperable.
- **La configuración de cada indicador** usa el diálogo propio de Vela.
- **Volume Profile**: hay perfil de rango fijo (dibujo) y de rango visible (VRVP); no hay perfil
  por sesión.
- **Dependencias**: `npm audit` avisa de DOMPurify 3.4.17, que declara monaco-editor 0.58.0.
  Monaco usa su propia copia interna y nunca activa `SAFE_FOR_TEMPLATES`, la única opción
  afectada. La «solución» que propone npm baja Monaco a 0.53, un cambio incompatible, y no se
  aplicó.
- **Tamaño**: la app pesa unos 9 MB sin comprimir (unos 2,4 MB comprimida) por Vela, Monaco y el
  motor de Pine. Para uso local no importa.
