# Licencias y atribuciones

Outliners Charts es un proyecto personal sin fines comerciales. Su código propio se publica bajo
**GNU AGPL-3.0-only** (archivo [`LICENSE`](../LICENSE)), porque incorpora componentes AGPL
(PineTS y vela-pinets). Si compartes o publicas el proyecto, comparte también su código fuente
bajo la misma licencia.

## Componentes que se ejecutan en la aplicación

| Componente | Versión fijada | Licencia | Uso |
|---|---|---|---|
| [@luxalgo/vela](https://velacharts.dev) | 0.11.3 | Apache-2.0 + NOTICE | Motor de gráficos, espacio de trabajo, dibujos, indicadores nativos, proveedores de datos |
| @luxalgo/vela-ui | 0.4.7 | Apache-2.0 | Componentes de interfaz de Vela (diálogos, menús, íconos) |
| [@luxalgo/vela-pinets](https://www.npmjs.com/package/@luxalgo/vela-pinets) | 0.3.6 | AGPL-3.0-only | Puente entre Vela y PineTS (`PineWorkerEngine`); su worker se usa **sin modificar** |
| [pinets](https://github.com/LuxAlgo/PineTS) | 0.13.1 | AGPL-3.0-only | Transpilador y motor de ejecución de Pine Script / PineTS |
| [monaco-editor](https://github.com/microsoft/monaco-editor) | 0.58.0 | MIT | Editor de código, con su paquete de idioma español |
| @zag-js/*, @floating-ui/*, acorn, acorn-walk, astring, marked, proxy-compare, csstype | — | MIT | Dependencias internas de Vela / PineTS / Monaco |
| @internationalized/number, @swc/helpers | — | Apache-2.0 | Dependencias internas |
| dompurify | — | MPL-2.0 o Apache-2.0 | Dependencia interna de Monaco |
| [@fontsource-variable/montserrat](https://fontsource.org/fonts/montserrat) | 5.3.1 | SIL OFL-1.1 | Tipografía Montserrat (© The Montserrat Project Authors), la del brandbook de Outliners. Se incluye en la app; la licencia viaja en el paquete |

## Herramientas de desarrollo (no se distribuyen en la app)

| Herramienta | Versión | Licencia |
|---|---|---|
| Vite | 8.4.4 | MIT |
| TypeScript | 5.9.3 | Apache-2.0 |
| @playwright/test | 1.66.0 | Apache-2.0 |
| @types/node | 24.19.5 | MIT |

## Atribución obligatoria de Vela (NOTICE)

El archivo NOTICE de Vela exige mostrar una atribución visible a Vela en cada pantalla con
gráficos. La aplicación **mantiene activada la marca de agua de Vela** (logotipo enlazado a
<https://velacharts.dev>, abajo a la izquierda de cada gráfico) y además la nombra con enlace en
«Acerca de Outliners Charts» (clic en el logotipo de la barra superior). No se ocultó ni se modificó.

Texto del aviso, incluido aquí como exige la sección 4(d) de la licencia Apache 2.0:

> Vela — Copyright (c) 2026 LuxAlgo — https://velacharts.dev
> This product includes the Vela charting library, developed by LuxAlgo.
> Any product, website, or application that displays charts rendered by this software must show a
> visible attribution to the Vela project on every page or screen where such a chart is displayed.

## Fuentes de datos

| Datos | Fuente | Condiciones |
|---|---|---|
| Velas y precios de mercado | APIs públicas de Binance, Coinbase y Hyperliquid | Sin claves ni cuentas |
| M2 y tipos de cambio (`ECONOMICS:`, `FX:`, `FX_IDC:`) | Reserva Federal (FRED y H.10), Banco Central Europeo, Banco de Japón, Banco de Inglaterra, Banco de Canadá, Banco Nacional Suizo, Banco de Rusia, Banco Central de la República de China (Taiwán), Autoridad Monetaria de Hong Kong, SingStat / Autoridad Monetaria de Singapur, Banco Central do Brasil, FMI, OCDE (vía FRED), Superintendencia Financiera de Colombia (datos.gov.co) y Eastmoney, que republica las cifras del Banco Popular de China | Estadísticas públicas, descargadas sin claves para uso personal y citadas con su fuente en [DATOS-MACRO.md](DATOS-MACRO.md). Cada fuente tiene sus propias condiciones de uso; algunas series de FRED son de terceros (por ejemplo, la OCDE). Los datos no forman parte del código: el servidor local los guarda en `node_modules/.cache/outliners-macro/` |

## Marcas

- **Outliners**: el logotipo, el isotipo, la paleta y la identidad visual son de Outliners
  (brandbook 2025) y **no están cubiertos por la licencia AGPL del código**. Archivos:
  `public/brand/*.svg`, `public/favicon.svg`, `src/brand/isotipo.svg` y `src/brand/horizontal.svg`,
  tomados como vectores del brandbook (la tipografía Futura del logotipo no se incluye). Se usan
  como indica el brandbook: versión blanca sobre fondos oscuros o con degradé, negra sobre blanco,
  sin cambiar colores ni deformar. En la marca de agua del gráfico, el logo horizontal se pinta
  muy tenue con el color de texto del tema, como el nombre del símbolo que lo acompaña.
- **Pine Script®** es una marca registrada de TradingView, Inc. Outliners Charts no está afiliado,
  patrocinado ni respaldado por TradingView. No usa logos, nombres comerciales ni APIs privadas de
  TradingView.
- **Vela**, **PineTS** y **LuxAlgo** son nombres de LuxAlgo.
- Binance, Coinbase y Hyperliquid son marcas de sus dueños; solo se usan sus APIs públicas de
  datos de mercado, sin claves ni cuentas.

## Código de ejemplo

Los indicadores de ejemplo de «Mis indicadores» y los scripts de las pruebas se escribieron para este
proyecto; no son copias de scripts publicados. Algunos implementan ideas clásicas del análisis
técnico (medias, RSI, MACD, el «squeeze» de Bollinger y Keltner). El de M2 global de las pruebas usa
los mismos símbolos de datos que los scripts públicos de M2 global, para comprobar que son
compatibles. Las señales de COMPRA/VENTA que muestran son ejemplos de programación, no
recomendaciones de inversión.
