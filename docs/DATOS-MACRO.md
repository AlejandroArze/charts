# Datos macro: M2 por economía y tipos de cambio

Outliners Charts sirve los símbolos macro que usan los indicadores de **M2 global** de TradingView,
con los mismos nombres, para que esos scripts funcionen sin cambios:

| Símbolo | Qué es | Ejemplo |
|---|---|---|
| `ECONOMICS:XXM2` | Oferta monetaria M2 de una economía, en su moneda | `ECONOMICS:USM2`, `ECONOMICS:CNM2` |
| `FX:XXXYYY`, `FX_IDC:XXXYYY` | Tipo de cambio diario: cuántos YYY vale un XXX | `FX:EURUSD`, `FX_IDC:CADUSD`, `FX_IDC:USDJPY` |
| Operaciones | `+ - * /`, paréntesis y números entre esos símbolos | `ECONOMICS:EUM2*FX:EURUSD`, `ECONOMICS:FIM2/FX_IDC:USDFIM` |

Funcionan en `request.security` (Pine y modo JavaScript) y también como símbolo del gráfico (por
ejemplo, escribir `ECONOMICS:EUM2*FX:EURUSD` en el buscador). En el gráfico se dibujan como línea:
hay un solo valor por período.

Todos los datos son **oficiales, gratuitos y sin claves de API**. No hay datos inventados: si una
serie no se puede descargar y no hay copia guardada, queda vacía (`na`) y la app avisa.

## Cómo funciona

- El servidor local que arranca `INICIAR.bat` (`npm run dev`, también `npm run preview`) descarga
  cada serie de su fuente (`server/macro.ts`) y la publica en `/api/macro/m2/<CÓDIGO>` y
  `/api/macro/fx/<MONEDA>`. Así el navegador no depende de que cada banco central permita pedidos
  desde otra página (CORS).
- Las series se guardan en `node_modules/.cache/outliners-macro/` y se renuevan cada 12 horas (M2)
  o 6 horas (divisas). Una copia de hasta 3 días se muestra al instante mientras se descarga la
  nueva. Si una fuente no responde, se sigue usando la última copia y la app lo avisa. Borrar esa
  carpeta fuerza una descarga completa.
- **La primera vez** se descargan unas 40 series y puede tardar hasta un minuto (la API del Banco
  Central Europeo es lenta). Después la carga es inmediata.
- Cada valor se fecha al **inicio de su período**: el M2 de octubre vale desde el 1 de octubre,
  aunque el banco central lo publique semanas después.
- En cualquier temporalidad, cada vela muestra el último valor publicado (sin huecos, como
  `gaps_off`). Las velas tienen apertura = máximo = mínimo = cierre.
- Unidades: todo en unidades de la moneda (no millones ni miles de millones). El M2 de EE. UU. de
  octubre de 2026 es 23 532 800 000 000 dólares.

### Detalle técnico: por qué pasan por el «relay» de scripts

PineTS (0.13.1) recorta el símbolo de `request.security` para quitar el exchange: se queda con el
texto entre el primer y el segundo «:». Así, `ECONOMICS:EUM2*FX:EURUSD` llegaría como `EUM2*FX`.
Para no modificar PineTS, el relay del entorno aislado de scripts (`src/pine/sandbox.ts`, con
`src/pine/macro-alias.ts`) entrega al worker esos textos con «~» en lugar de «:» y devuelve los «:»
a cada pedido de datos antes de que llegue a Vela. El código del usuario no cambia.

## Series de M2

Datos disponibles al 16/12/2026. «Desde» es el primer mes que da la fuente.

| Código | Economía | Fuente oficial | Unidad original | Desde | Último dato |
|---|---|---|---|---|---|
| `USM2` | Estados Unidos | Reserva Federal, FRED serie [`M2SL`](https://fred.stlouisfed.org/series/M2SL) (desestacionalizada) | miles de millones USD | 1999-01 | 2026-10 |
| `EUM2` | Zona euro | Banco Central Europeo, [`BSI.M.U2.Y.V.M20.X.1.U2.2300.Z01.E`](https://data.ecb.europa.eu/data/datasets/BSI) | millones EUR | 1999-01 | 2026-10 |
| `CNM2` | China | Banco Popular de China, publicado por el [centro de datos de Eastmoney](https://data.eastmoney.com/cjsj/hbgyl.html) (`RPT_ECONOMY_CURRENCY_SUPPLY`) | 100 millones CNY | 2008-01 | 2026-11 |
| `JPM2` | Japón | Banco de Japón, [API de estadísticas](https://www.stat-search.boj.or.jp/) `MD02` / `MAM1NAM2M2MO` (promedio mensual) | 100 millones JPY | 2003-04 | 2026-11 |
| `GBM2` | Reino Unido | Banco de Inglaterra, [IADB](https://www.bankofengland.co.uk/boeapps/database/) serie `LPMVWYH` (M2 del Reino Unido calculado con la definición de la zona euro, en libras y otras monedas, sin desestacionalizar) | millones GBP | 1999-01 | 2026-10 |
| `CAM2` | Canadá | Banco de Canadá, [Valet](https://www.bankofcanada.ca/valet/docs) serie `V41552796` (M2 bruto, desestacionalizado) | millones CAD | 1999-01 | 2026-09 |
| `CHM2` | Suiza | Banco Nacional Suizo, [cubo `snbmonagg`](https://data.snb.ch/en/topics/snb/cube/snbmonagg) (M2) | millones CHF | 1984-12 | 2026-10 |
| `FIM2` | Finlandia | Banco Central Europeo, BSI (aporte de Finlandia) — **aproximación** | millones EUR | 1999-01 | 2026-10 |
| `RUM2` | Rusia | Banco de Rusia, [servicio de datos](https://cbr.ru/eng/statistics/macro_itm/dkfs/monetary_agg/) (M2, total) | miles de millones RUB | 1999-01 | 2026-10 |
| `NZM2` | Nueva Zelanda | FMI, [Monetary and Financial Statistics](https://data.imf.org/) `MFS_MA` — **aproximación** | NZD | 2013-01 | 2026-05 |
| `TWM2` | Taiwán | Banco Central de la República de China (Taiwán), [datos abiertos `EF15M01`](https://data.gov.tw/en/datasets/6024) (M2, promedio diario, original) | millones TWD | 1987-05 | 2026-10 |
| `HKM2` | Hong Kong | Autoridad Monetaria de Hong Kong, [API](https://apidocs.hkma.gov.hk/documentation/market-data-and-statistics/monthly-statistical-bulletin/money/supply-adjusted) `money/supply-adjusted`, campo `m2_total` (todas las monedas) | millones HKD | 1997-04 | 2026-10 |
| `INM2` | India | OCDE vía FRED, serie [`MANMM101INM189S`](https://fred.stlouisfed.org/series/MANMM101INM189S) (M1) — **aproximación** | INR | 1999-01 | 2023-10 |
| `PHM2` | Filipinas | FMI, `MFS_MA` — **aproximación** | PHP | 2001-12 | 2023-09 |
| `SGM2` | Singapur | Autoridad Monetaria de Singapur vía [SingStat](https://tablebuilder.singstat.gov.sg/) (tablas `M920281` hasta junio de 2021 y `M701111` desde julio de 2021) | millones SGD | 1991-01 | 2026-10 |
| `BRM2` | Brasil | Banco Central do Brasil, [SGS](https://www3.bcb.gov.br/sgspub/) serie 27810 | miles BRL | 2001-12 | 2026-10 |
| `COM2` | Colombia | FMI, `MFS_MA` — **aproximación** | COP | 2001-12 | 2026-08 |
| `MXM2` | México | FMI, `MFS_MA` — **aproximación** | MXN | 2001-12 | 2026-09 |
| `AEM2` | Emiratos Árabes Unidos | FMI, `MFS_MA` — **aproximación** | AED | 2001-12 | 2026-04 |
| `TRM2` | Turquía | FMI, `MFS_MA` — **aproximación** | TRY | 2001-12 | 2026-02 |
| `ZAM2` | Sudáfrica | FMI, `MFS_MA` — **aproximación** | ZAR | 2001-12 | 2026-09 |

### Aproximaciones y por qué

Para estas economías no se encontró una fuente oficial, gratuita y **sin clave** con el M2 exacto
que muestra TradingView. Se usa la cifra oficial más cercana; el editor lo indica al ejecutar un
script que las pide.

| Código | Qué se usa | Por qué |
|---|---|---|
| `NZM2`, `COM2`, `MXM2`, `AEM2`, `TRM2`, `ZAM2` | «Dinero amplio» (*broad money*) que cada banco central reporta al FMI | El Banco de la Reserva de Nueva Zelanda rechaza las descargas automáticas; las API de Banxico, INEGI y del Banco Central de Turquía exigen una clave; la API pública del Banco de la Reserva de Sudáfrica no incluye el M2, el Banco de la República de Colombia no ofrece una API sin clave y el Banco Central de los Emiratos no tiene una API de datos. La definición de «dinero amplio» de cada país puede incluir más o menos que su M2 nacional. El FMI tiene a Nueva Zelanda solo desde 2013 |
| `PHM2` | Dinero amplio del FMI, **último dato septiembre de 2023** | El Banco Central de Filipinas no tiene una API de datos y la serie del FMI llega hasta septiembre de 2023 |
| `INM2` | M1 de India (OCDE), **último dato octubre de 2023** | El Banco de la Reserva de India no publica una API. Allí el M2 es el M1 más los depósitos de ahorro en las cajas postales, así que el M1 queda algo por debajo |
| `FIM2` | Depósitos de Finlandia que forman el M2: a la vista, a plazo de hasta 2 años y con preaviso de hasta 3 meses (162 976 millones EUR en octubre de 2026) | Finlandia usa el euro. El BCE publica los depósitos de cada país, pero no reparte el efectivo por país: a esta serie le falta ese componente, así que queda algo por debajo del M2 real |

Una serie con último dato viejo (India, Filipinas) se mantiene en su último valor hasta hoy, como
hace `request.security` con `barmerge.gaps_off`, el valor por defecto.

## Tipos de cambio

Se publican como «dólares por una unidad» de cada moneda y cualquier par se calcula con ellos:
`XXXYYY = (USD por XXX) / (USD por YYY)`.

| Monedas | Fuente | Frecuencia |
|---|---|---|
| EUR, GBP, JPY, CHF, CAD, AUD, NZD, CNY, HKD, TWD, INR, SGD, KRW, THB, MYR, LKR, BRL, MXN, ZAR, SEK, NOK, DKK | Reserva Federal, [H.10](https://www.federalreserve.gov/releases/h10/) vía FRED (series `DEX…`) | Diaria (FRED la publica una vez por semana) |
| PHP, TRY, IDR, ILS, PLN, CZK, HUF, RON, BGN, ISK | Banco Central Europeo, [tipos de referencia](https://data.ecb.europa.eu/data/datasets/EXR) (cruce con EUR/USD del mismo día) | Diaria |
| RUB | Banco de Rusia, [cotización oficial](https://www.cbr.ru/eng/currency_base/dynamics/) | Diaria |
| COP | Superintendencia Financiera de Colombia, TRM en [datos.gov.co](https://www.datos.gov.co/resource/32sa-8pi3.json) | Diaria |
| AED | Paridad fija del Banco Central de los EAU: 3,6725 AED por USD (desde 1997) | Constante |
| FIM | Marco finlandés: 5,94573 FIM por EUR, tasa fija desde 1999 (`FX_IDC:USDFIM` = 5,94573 / EURUSD) | La del euro |

## Verificación

- **Prueba 39** (`tests/app.spec.ts`): un script de M2 global con las 21 economías (como el de
  MigueFinance) tiene valor en todas las velas. Las operaciones coinciden con las series publicadas
  por el servidor local, y `ECONOMICS:USM2` coincide con la serie `M2SL` bajada directamente de
  FRED.
- El 16/12/2026 el M2 global de esas 21 economías da **123,73 billones de USD** (TradingView mostraba
  unos 123 billones).
- La suma completa empieza en **enero de 2013**, el primer dato de Nueva Zelanda en el FMI. Antes,
  el script da `na`, porque en Pine una suma con un `na` da `na`.

## Uso de los datos

Son estadísticas públicas de bancos centrales, el FMI, la OCDE y oficinas de estadística, que se
descargan para uso personal y se citan aquí con su fuente. El M2 de China se toma del centro de datos
de Eastmoney, que republica las cifras del Banco Popular de China, porque la oficina de estadística
de China rechazó las descargas automáticas (error 403). No se usan datos ni API privadas de
TradingView.
