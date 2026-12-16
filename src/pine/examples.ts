// Original example scripts shipped with the app (written for Outliners Charts; not copied
// from any third-party script). Signals are illustrative technical examples only.
import type { ScriptLanguage } from './scripts';

export interface ExampleScript {
    key: string;
    name: string;
    description: string;
    category: string;
    language: ScriptLanguage;
    source: string;
}

export const EXAMPLES: ExampleScript[] = [
    {
        key: 'demo',
        name: 'Outliners Demo · Tendencia y señales',
        description: 'Cinta de EMAs coloreada por tendencia, bandas ATR, señales de compra/venta de ejemplo y panel resumen.',
        category: 'Señales',
        language: 'pine',
        source: `//@version=5
indicator("Outliners Demo · Tendencia y señales", shorttitle="OC Demo", overlay=true)
// Ejemplo original de Outliners Charts. Las señales son ejemplos técnicos, no recomendaciones.
fastLen = input.int(21, "EMA rápida", minval=1, group="Medias")
slowLen = input.int(55, "EMA lenta", minval=1, group="Medias")
trendLen = input.int(200, "EMA de tendencia", minval=1, group="Medias")
atrLen = input.int(14, "Periodo ATR", minval=1, group="Bandas")
atrMult = input.float(2.0, "Multiplicador ATR", minval=0.1, step=0.1, group="Bandas")
showSignals = input.bool(true, "Mostrar señales de ejemplo", group="Señales")

fast = ta.ema(close, fastLen)
slow = ta.ema(close, slowLen)
trend = ta.ema(close, trendLen)
atr = ta.atr(atrLen)
upper = slow + atr * atrMult
lower = slow - atr * atrMult

bull = fast > slow and close > trend
bear = fast < slow and close < trend
ribbonColor = bull ? color.new(#22c55e, 70) : bear ? color.new(#ef4444, 70) : color.new(#a78bfa, 80)

pFast = plot(fast, "EMA rápida", color=#22d3ee, linewidth=2)
pSlow = plot(slow, "EMA lenta", color=#a78bfa, linewidth=2)
plot(trend, "EMA de tendencia", color=#f59e0b, linewidth=3)
fill(pFast, pSlow, color=ribbonColor, title="Cinta de tendencia")
pUp = plot(upper, "Banda superior", color=color.new(#22d3ee, 60))
pLo = plot(lower, "Banda inferior", color=color.new(#22d3ee, 60))
fill(pUp, pLo, color=color.new(#22d3ee, 94), title="Banda ATR")

crossUp = ta.crossover(fast, slow)
crossDn = ta.crossunder(fast, slow)
buy = showSignals and crossUp and close > trend
sell = showSignals and crossDn and close < trend
plotshape(buy, "Compra (ejemplo)", shape.labelup, location.belowbar, color=#22c55e, text="COMPRA", textcolor=color.white, size=size.small)
plotshape(sell, "Venta (ejemplo)", shape.labeldown, location.abovebar, color=#ef4444, text="VENTA", textcolor=color.white, size=size.small)
alertcondition(buy, "Compra (ejemplo)", "Señal técnica de ejemplo: cruce alcista a favor de la tendencia")
alertcondition(sell, "Venta (ejemplo)", "Señal técnica de ejemplo: cruce bajista a favor de la tendencia")

var table panel = table.new(position.top_right, 2, 3, bgcolor=color.new(#041111, 10), border_width=1, border_color=color.new(#25a091, 40))
if barstate.islast
    table.cell(panel, 0, 0, "Outliners Demo", text_color=#51dfc5)
    table.cell(panel, 1, 0, "ejemplo técnico", text_color=color.gray)
    table.cell(panel, 0, 1, "Tendencia", text_color=color.white)
    table.cell(panel, 1, 1, bull ? "Alcista" : bear ? "Bajista" : "Neutral", text_color=bull ? #22c55e : bear ? #ef4444 : #a78bfa)
    table.cell(panel, 0, 2, "ATR", text_color=color.white)
    table.cell(panel, 1, 2, str.tostring(atr, "#.##"), text_color=color.white)
`,
    },
    {
        key: 'ema-ribbon',
        name: 'EMA 20/50/200',
        description: 'Tres medias móviles exponenciales configurables sobre el precio.',
        category: 'Tendencia',
        language: 'pine',
        source: `//@version=5
indicator("EMA 20/50/200", overlay=true)
src = input.source(close, "Fuente")
len1 = input.int(20, "EMA rápida", minval=1)
len2 = input.int(50, "EMA media", minval=1)
len3 = input.int(200, "EMA lenta", minval=1)
plot(ta.ema(src, len1), "EMA 20", color=#22d3ee, linewidth=1)
plot(ta.ema(src, len2), "EMA 50", color=#a78bfa, linewidth=2)
plot(ta.ema(src, len3), "EMA 200", color=#f59e0b, linewidth=3)
`,
    },
    {
        key: 'ma-cross',
        name: 'Cruce de medias',
        description: 'Cruce de una media rápida y una lenta (EMA o SMA) con marcas y alertas.',
        category: 'Señales',
        language: 'pine',
        source: `//@version=5
indicator("Cruce de medias", overlay=true)
fastLen = input.int(9, "Media rápida", minval=1)
slowLen = input.int(21, "Media lenta", minval=1)
useEma = input.bool(true, "Usar EMA (si no, SMA)")
fast = useEma ? ta.ema(close, fastLen) : ta.sma(close, fastLen)
slow = useEma ? ta.ema(close, slowLen) : ta.sma(close, slowLen)
up = ta.crossover(fast, slow)
down = ta.crossunder(fast, slow)
plot(fast, "Rápida", color=#22c55e, linewidth=2)
plot(slow, "Lenta", color=#ef4444, linewidth=2)
plotshape(up, "Cruce alcista", shape.triangleup, location.belowbar, color=#22c55e, size=size.small)
plotshape(down, "Cruce bajista", shape.triangledown, location.abovebar, color=#ef4444, size=size.small)
alertcondition(up, "Cruce alcista", "La media rápida cruzó por encima de la lenta")
alertcondition(down, "Cruce bajista", "La media rápida cruzó por debajo de la lenta")
`,
    },
    {
        key: 'rsi',
        name: 'RSI personalizado',
        description: 'RSI con zonas de sobrecompra/sobreventa coloreadas.',
        category: 'Momentum',
        language: 'pine',
        source: `//@version=5
indicator("RSI personalizado", overlay=false)
len = input.int(14, "Longitud", minval=1)
src = input.source(close, "Fuente")
ob = input.int(70, "Sobrecompra")
os = input.int(30, "Sobreventa")
r = ta.rsi(src, len)
col = r > ob ? #ef4444 : r < os ? #22c55e : #a78bfa
plot(r, "RSI", color=col, linewidth=2)
hline(ob, "Sobrecompra", color=#ef4444, linestyle=hline.style_dashed)
hline(os, "Sobreventa", color=#22c55e, linestyle=hline.style_dashed)
hline(50, "Nivel medio", color=color.gray, linestyle=hline.style_dotted)
bgcolor(r > ob ? color.new(#ef4444, 88) : r < os ? color.new(#22c55e, 88) : na)
`,
    },
    {
        key: 'macd',
        name: 'MACD personalizado (v6)',
        description: 'MACD con histograma de cuatro colores. Escrito en Pine Script v6.',
        category: 'Momentum',
        language: 'pine',
        source: `//@version=6
indicator("MACD personalizado", overlay=false)
fastLen = input.int(12, "Rápida", minval=1)
slowLen = input.int(26, "Lenta", minval=1)
sigLen = input.int(9, "Señal", minval=1)
[macdLine, signalLine, hist] = ta.macd(close, fastLen, slowLen, sigLen)
histColor = hist >= 0 ? (hist > hist[1] ? #22c55e : #86efac) : (hist < hist[1] ? #ef4444 : #fca5a5)
plot(hist, "Histograma", color=histColor, style=plot.style_columns)
plot(macdLine, "MACD", color=#22d3ee, linewidth=2)
plot(signalLine, "Señal", color=#f59e0b, linewidth=2)
hline(0, "Cero", color=color.gray)
`,
    },
    {
        key: 'bb',
        name: 'Bandas de Bollinger',
        description: 'Bandas de Bollinger con relleno.',
        category: 'Volatilidad',
        language: 'pine',
        source: `//@version=5
indicator("Bandas de Bollinger", shorttitle="BB", overlay=true)
len = input.int(20, "Longitud", minval=1)
mult = input.float(2.0, "Desviaciones", minval=0.1, step=0.1)
src = input.source(close, "Fuente")
[mid, upper, lower] = ta.bb(src, len, mult)
p1 = plot(upper, "Superior", color=#22d3ee)
p2 = plot(lower, "Inferior", color=#22d3ee)
plot(mid, "Media", color=#f59e0b)
fill(p1, p2, color=color.new(#22d3ee, 90), title="Fondo")
`,
    },
    {
        key: 'breakout',
        name: 'Señales de ruptura',
        description: 'Ruptura del máximo/mínimo de las últimas N velas, con marcas y alertas.',
        category: 'Señales',
        language: 'pine',
        source: `//@version=5
indicator("Señales de ruptura", overlay=true)
len = input.int(20, "Velas del rango", minval=2)
hiNow = ta.highest(high, len)
loNow = ta.lowest(low, len)
hi = hiNow[1]
lo = loNow[1]
breakUp = ta.crossover(close, hi)
breakDn = ta.crossunder(close, lo)
plot(hi, "Máximo del rango", color=color.new(#22c55e, 30), style=plot.style_stepline)
plot(lo, "Mínimo del rango", color=color.new(#ef4444, 30), style=plot.style_stepline)
plotshape(breakUp, "Ruptura alcista", shape.labelup, location.belowbar, color=#22c55e, text="Ruptura", textcolor=color.white, size=size.small)
plotshape(breakDn, "Ruptura bajista", shape.labeldown, location.abovebar, color=#ef4444, text="Ruptura", textcolor=color.white, size=size.small)
alertcondition(breakUp, "Ruptura alcista", "El cierre superó el máximo del rango")
alertcondition(breakDn, "Ruptura bajista", "El cierre perforó el mínimo del rango")
`,
    },
    {
        key: 'trend',
        name: 'Indicador de tendencia',
        description: 'Tendencia por SuperTrend con color de velas y marcas de cambio.',
        category: 'Tendencia',
        language: 'pine',
        source: `//@version=5
indicator("Indicador de tendencia", overlay=true)
atrLen = input.int(10, "Periodo ATR", minval=1)
factor = input.float(3.0, "Multiplicador", minval=0.1, step=0.1)
[st, dir] = ta.supertrend(factor, atrLen)
upTrend = dir < 0
plot(upTrend ? st : na, "Soporte", color=#22c55e, linewidth=2, style=plot.style_linebr)
plot(upTrend ? na : st, "Resistencia", color=#ef4444, linewidth=2, style=plot.style_linebr)
barcolor(upTrend ? #22c55e : #ef4444)
plotshape(upTrend and not upTrend[1], "Cambio a alcista", shape.circle, location.belowbar, color=#22c55e, size=size.tiny)
plotshape(not upTrend and upTrend[1], "Cambio a bajista", shape.circle, location.abovebar, color=#ef4444, size=size.tiny)
`,
    },
    {
        key: 'mtf',
        name: 'Multi-timeframe (request.security)',
        description: 'EMA y tendencia de una temporalidad superior sobre el gráfico actual.',
        category: 'Multi-timeframe',
        language: 'pine',
        source: `//@version=5
indicator("Multi-timeframe", overlay=true)
tf = input.timeframe("D", "Temporalidad superior")
len = input.int(20, "EMA", minval=1)
htfEma = request.security(syminfo.tickerid, tf, ta.ema(close, len))
htfClose = request.security(syminfo.tickerid, tf, close)
plot(htfEma, "EMA temporalidad superior", color=#f59e0b, linewidth=2, style=plot.style_stepline)
bgcolor(htfClose > htfEma ? color.new(#22c55e, 92) : color.new(#ef4444, 92))
`,
    },
    {
        key: 'strategy',
        name: 'Estrategia de ejemplo · Cruce EMA',
        description: 'Estrategia simple para el Probador de estrategias (comisión 0,1 %).',
        category: 'Estrategias',
        language: 'pine',
        source: `//@version=5
strategy("Estrategia de ejemplo · Cruce EMA", overlay=true, initial_capital=10000, default_qty_type=strategy.percent_of_equity, default_qty_value=10, commission_type=strategy.commission.percent, commission_value=0.1)
fastLen = input.int(12, "EMA rápida", minval=1)
slowLen = input.int(26, "EMA lenta", minval=1)
fast = ta.ema(close, fastLen)
slow = ta.ema(close, slowLen)
plot(fast, "EMA rápida", color=#22d3ee)
plot(slow, "EMA lenta", color=#f59e0b)
goLong = ta.crossover(fast, slow)
goFlat = ta.crossunder(fast, slow)
if goLong
    strategy.entry("Largo", strategy.long)
if goFlat
    strategy.close("Largo")
`,
    },
    {
        key: 'js-ema',
        name: 'EMA doble (PineTS JavaScript)',
        description: 'El mismo tipo de indicador escrito con la sintaxis JavaScript de PineTS. Requiere permiso explícito.',
        category: 'Tendencia',
        language: 'pinets-js',
        source: `// PineTS (JavaScript) · ejemplo original de Outliners Charts.
// Se ejecuta en el modo «PineTS (JavaScript)», dentro del entorno aislado.
($) => {
    const { close } = $.data;
    const { ta, plot, indicator } = $.pine;
    indicator('EMA doble (PineTS JS)', { overlay: true });
    const fast = ta.ema(close, 20);
    const slow = ta.ema(close, 50);
    plot(fast, 'EMA 20', { color: '#22d3ee', linewidth: 2 });
    plot(slow, 'EMA 50', { color: '#f59e0b', linewidth: 2 });
}
`,
    },
];

export const BLANK_PINE = `//@version=6
indicator("Mi indicador", overlay=true)
len = input.int(20, "Longitud", minval=1)
plot(ta.sma(close, len), "SMA", color=#7b61ff, linewidth=2)
`;

export const BLANK_JS = `// PineTS (JavaScript)
($) => {
    const { close } = $.data;
    const { ta, plot, indicator } = $.pine;
    indicator('Mi indicador JS', { overlay: true });
    plot(ta.sma(close, 20), 'SMA', { color: '#7b61ff', linewidth: 2 });
}
`;
