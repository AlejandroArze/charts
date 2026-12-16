// Pine Script support for Monaco: syntax highlighting (Monarch), indentation rules,
// completions for keywords / built-ins / namespace members, and the app's editor themes.
import type * as Monaco from 'monaco-editor';

const KEYWORDS = ['if', 'else', 'for', 'to', 'by', 'in', 'while', 'switch', 'var', 'varip', 'and', 'or', 'not', 'import', 'export', 'method', 'type', 'enum', 'continue', 'break', 'as'];
const TYPES = ['int', 'float', 'bool', 'string', 'color', 'line', 'label', 'box', 'table', 'linefill', 'polyline', 'array', 'matrix', 'map', 'series', 'simple', 'const', 'void'];
const CONSTANTS = ['true', 'false', 'na'];
const VARIABLES = ['open', 'high', 'low', 'close', 'volume', 'hl2', 'hlc3', 'ohlc4', 'hlcc4', 'time', 'time_close', 'bar_index', 'last_bar_index', 'last_bar_time', 'timenow', 'year', 'month', 'weekofyear', 'dayofmonth', 'dayofweek', 'hour', 'minute', 'second'];

const FUNCTIONS: Record<string, string> = {
    indicator: 'indicator(title, shorttitle, overlay, format, precision, ...)',
    strategy: 'strategy(title, shorttitle, overlay, initial_capital, default_qty_type, default_qty_value, commission_type, commission_value, ...)',
    library: 'library(title, overlay)',
    plot: 'plot(series, title, color, linewidth, style, ...)',
    plotshape: 'plotshape(series, title, style, location, color, text, textcolor, size, ...)',
    plotchar: 'plotchar(series, title, char, location, color, text, size, ...)',
    plotarrow: 'plotarrow(series, title, colorup, colordown, ...)',
    plotcandle: 'plotcandle(open, high, low, close, title, color, wickcolor, bordercolor)',
    plotbar: 'plotbar(open, high, low, close, title, color)',
    hline: 'hline(price, title, color, linestyle, linewidth)',
    fill: 'fill(plot1, plot2, color, title)',
    bgcolor: 'bgcolor(color, offset, title)',
    barcolor: 'barcolor(color, offset, title)',
    alertcondition: 'alertcondition(condition, title, message)',
    alert: 'alert(message, freq)',
    nz: 'nz(source, replacement)',
    na: 'na(x)',
    fixnan: 'fixnan(source)',
    timestamp: 'timestamp(year, month, day, hour, minute, second)',
    max_bars_back: 'max_bars_back(var, num)',
};

const NAMESPACES: Record<string, string[]> = {
    ta: ['sma', 'ema', 'wma', 'rma', 'hma', 'vwma', 'swma', 'alma', 'linreg', 'rsi', 'macd', 'stoch', 'cci', 'mfi', 'atr', 'tr', 'bb', 'bbw', 'kc', 'kcw', 'dmi', 'supertrend', 'sar', 'mom', 'roc', 'change', 'cum', 'highest', 'lowest', 'highestbars', 'lowestbars', 'crossover', 'crossunder', 'cross', 'rising', 'falling', 'pivothigh', 'pivotlow', 'valuewhen', 'barssince', 'stdev', 'variance', 'dev', 'median', 'mode', 'percentrank', 'percentile_linear_interpolation', 'percentile_nearest_rank', 'correlation', 'cog', 'cmo', 'tsi', 'wpr', 'obv', 'accdist', 'pvt', 'vwap', 'range', 'max', 'min'],
    math: ['abs', 'avg', 'ceil', 'floor', 'round', 'round_to_mintick', 'max', 'min', 'pow', 'sqrt', 'log', 'log10', 'exp', 'sign', 'sum', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'todegrees', 'toradians', 'random', 'pi', 'e', 'phi', 'rphi'],
    request: ['security', 'security_lower_tf', 'financial', 'dividends', 'earnings', 'splits', 'quandl', 'economic', 'seed'],
    input: ['int', 'float', 'bool', 'string', 'color', 'source', 'timeframe', 'symbol', 'session', 'price', 'time', 'text_area', 'enum'],
    str: ['tostring', 'tonumber', 'format', 'length', 'contains', 'startswith', 'endswith', 'replace', 'replace_all', 'split', 'substring', 'upper', 'lower', 'pos', 'match', 'trim', 'repeat', 'format_time'],
    color: ['new', 'rgb', 'r', 'g', 'b', 't', 'from_gradient', 'red', 'green', 'blue', 'orange', 'yellow', 'purple', 'fuchsia', 'lime', 'teal', 'aqua', 'navy', 'maroon', 'olive', 'silver', 'gray', 'white', 'black'],
    array: ['new_float', 'new_int', 'new_bool', 'new_string', 'new_color', 'from', 'push', 'pop', 'shift', 'unshift', 'get', 'set', 'size', 'clear', 'sum', 'avg', 'min', 'max', 'sort', 'reverse', 'slice', 'includes', 'indexof', 'remove', 'insert', 'first', 'last', 'stdev', 'median'],
    strategy: ['entry', 'exit', 'close', 'close_all', 'order', 'cancel', 'cancel_all', 'long', 'short', 'position_size', 'position_avg_price', 'equity', 'netprofit', 'openprofit', 'closedtrades', 'opentrades', 'wintrades', 'losstrades', 'initial_capital', 'percent_of_equity', 'fixed', 'cash', 'commission'],
    syminfo: ['tickerid', 'ticker', 'prefix', 'currency', 'basecurrency', 'mintick', 'pointvalue', 'timezone', 'session', 'type', 'description'],
    timeframe: ['period', 'multiplier', 'isintraday', 'isdaily', 'isweekly', 'ismonthly', 'isminutes', 'isseconds', 'in_seconds', 'change'],
    barstate: ['isfirst', 'islast', 'isrealtime', 'isnew', 'isconfirmed', 'ishistory', 'islastconfirmedhistory'],
    line: ['new', 'delete', 'set_xy1', 'set_xy2', 'set_color', 'set_width', 'set_style', 'set_extend', 'get_price', 'style_solid', 'style_dashed', 'style_dotted'],
    label: ['new', 'delete', 'set_text', 'set_xy', 'set_color', 'set_textcolor', 'set_style', 'style_label_up', 'style_label_down', 'style_none'],
    box: ['new', 'delete', 'set_lefttop', 'set_rightbottom', 'set_bgcolor', 'set_border_color'],
    table: ['new', 'cell', 'delete', 'clear', 'cell_set_text', 'cell_set_bgcolor', 'cell_set_text_color'],
    shape: ['xcross', 'cross', 'circle', 'triangleup', 'triangledown', 'flag', 'arrowup', 'arrowdown', 'labelup', 'labeldown', 'square', 'diamond'],
    location: ['abovebar', 'belowbar', 'top', 'bottom', 'absolute'],
    size: ['auto', 'tiny', 'small', 'normal', 'large', 'huge'],
    position: ['top_left', 'top_center', 'top_right', 'middle_left', 'middle_center', 'middle_right', 'bottom_left', 'bottom_center', 'bottom_right'],
    plot: ['style_line', 'style_linebr', 'style_stepline', 'style_histogram', 'style_columns', 'style_area', 'style_circles', 'style_cross'],
    hline: ['style_solid', 'style_dashed', 'style_dotted'],
    extend: ['none', 'left', 'right', 'both'],
    barmerge: ['gaps_on', 'gaps_off', 'lookahead_on', 'lookahead_off'],
    format: ['price', 'volume', 'percent', 'mintick', 'inherit'],
};

let registered = false;

export function registerPineLanguage(monaco: typeof Monaco): void {
    if (registered) return;
    registered = true;
    monaco.languages.register({ id: 'pine', extensions: ['.pine'], aliases: ['Pine Script', 'pine'] });
    monaco.languages.setMonarchTokensProvider('pine', {
        keywords: KEYWORDS,
        typeKeywords: TYPES,
        constants: CONSTANTS,
        builtins: [...Object.keys(FUNCTIONS), ...VARIABLES],
        namespaces: Object.keys(NAMESPACES),
        tokenizer: {
            root: [
                [/\/\/\s*@\w+.*$/, 'annotation'],
                [/\/\/.*$/, 'comment'],
                [/#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?\b/, 'number.hex'],
                [/\d+\.\d*([eE][-+]?\d+)?|\.\d+([eE][-+]?\d+)?|\d+([eE][-+]?\d+)?/, 'number'],
                [/"([^"\\]|\\.)*"/, 'string'],
                [/'([^'\\]|\\.)*'/, 'string'],
                [/([a-zA-Z_]\w*)(?=\s*\.)/, { cases: { '@namespaces': 'type.identifier', '@default': 'identifier' } }],
                [/[a-zA-Z_]\w*(?=\s*\()/, { cases: { '@keywords': 'keyword', '@builtins': 'predefined', '@default': 'function' } }],
                [/[a-zA-Z_]\w*/, { cases: { '@keywords': 'keyword', '@typeKeywords': 'type', '@constants': 'constant', '@builtins': 'predefined', '@default': 'identifier' } }],
                [/:=|=>|==|!=|<=|>=|\?|:|[-+*/%<>=]/, 'operator'],
                [/[{}()[\]]/, '@brackets'],
                [/[,.]/, 'delimiter'],
            ],
        },
    });
    monaco.languages.setLanguageConfiguration('pine', {
        comments: { lineComment: '//' },
        brackets: [['(', ')'], ['[', ']']],
        autoClosingPairs: [
            { open: '(', close: ')' },
            { open: '[', close: ']' },
            { open: '"', close: '"', notIn: ['string'] },
            { open: "'", close: "'", notIn: ['string'] },
        ],
        surroundingPairs: [
            { open: '(', close: ')' },
            { open: '[', close: ']' },
            { open: '"', close: '"' },
        ],
        indentationRules: {
            increaseIndentPattern: /^\s*(if|else|for|while|switch)\b.*$|^.*=>\s*$/,
            decreaseIndentPattern: /^\s*else\b/,
        },
        onEnterRules: [
            { beforeText: /^\s*(if|else|for|while|switch)\b.*$/, action: { indentAction: monaco.languages.IndentAction.Indent } },
            { beforeText: /^.*=>\s*$/, action: { indentAction: monaco.languages.IndentAction.Indent } },
        ],
    });

    const kinds = monaco.languages.CompletionItemKind;
    monaco.languages.registerCompletionItemProvider('pine', {
        triggerCharacters: ['.'],
        provideCompletionItems(model, position) {
            const word = model.getWordUntilPosition(position);
            const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
            const before = model.getLineContent(position.lineNumber).slice(0, word.startColumn - 1);
            const ns = /([a-zA-Z_]\w*)\.\s*$/.exec(before)?.[1];
            if (ns && NAMESPACES[ns]) {
                return {
                    suggestions: NAMESPACES[ns].map((m) => ({ label: m, kind: kinds.Method, insertText: m, detail: `${ns}.${m}`, range })),
                };
            }
            const suggestions: Monaco.languages.CompletionItem[] = [
                ...KEYWORDS.map((k) => ({ label: k, kind: kinds.Keyword, insertText: k, range })),
                ...TYPES.map((k) => ({ label: k, kind: kinds.TypeParameter, insertText: k, range })),
                ...CONSTANTS.map((k) => ({ label: k, kind: kinds.Constant, insertText: k, range })),
                ...VARIABLES.map((k) => ({ label: k, kind: kinds.Variable, insertText: k, detail: 'serie incorporada', range })),
                ...Object.keys(NAMESPACES).map((k) => ({ label: k, kind: kinds.Module, insertText: k, detail: 'espacio de nombres', range })),
                ...Object.entries(FUNCTIONS).map(([k, sig]) => ({ label: k, kind: kinds.Function, insertText: k, detail: sig, range })),
                {
                    label: 'indicator (plantilla)',
                    kind: kinds.Snippet,
                    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                    insertText: '//@version=6\nindicator("${1:Mi indicador}", overlay=${2:true})\n${0}',
                    detail: 'Estructura mínima de un indicador',
                    range,
                },
            ];
            return { suggestions };
        },
    });
}

export function defineEditorThemes(monaco: typeof Monaco): void {
    const rules = (dark: boolean): Monaco.editor.ITokenThemeRule[] => [
        { token: 'comment', foreground: dark ? '6B7394' : '8A90A6', fontStyle: 'italic' },
        { token: 'annotation', foreground: dark ? 'A78BFA' : '6D4AFF', fontStyle: 'bold' },
        { token: 'keyword', foreground: dark ? 'C084FC' : '7C3AED' },
        { token: 'type', foreground: dark ? '22D3EE' : '0E7490' },
        { token: 'type.identifier', foreground: dark ? '22D3EE' : '0E7490' },
        { token: 'constant', foreground: dark ? 'F59E0B' : 'B45309' },
        { token: 'predefined', foreground: dark ? '60A5FA' : '1D4ED8' },
        { token: 'function', foreground: dark ? '93C5FD' : '2563EB' },
        { token: 'number', foreground: dark ? 'FBBF24' : 'B45309' },
        { token: 'number.hex', foreground: dark ? 'F472B6' : 'BE185D' },
        { token: 'string', foreground: dark ? '86EFAC' : '15803D' },
        { token: 'operator', foreground: dark ? 'E5E7EB' : '374151' },
    ];
    monaco.editor.defineTheme('oc-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: rules(true),
        colors: { 'editor.background': '#041111', 'editor.lineHighlightBackground': '#0B1F1C', 'editorLineNumber.foreground': '#2F524C', 'editorGutter.background': '#041111' },
    });
    monaco.editor.defineTheme('oc-light', {
        base: 'vs',
        inherit: true,
        rules: rules(false),
        colors: { 'editor.background': '#FFFFFF', 'editor.lineHighlightBackground': '#F4F5FA' },
    });
}
