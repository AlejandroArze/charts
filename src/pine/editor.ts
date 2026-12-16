// The script editor: Monaco in a strip docked under the charts (WidgetContext.dockStrip),
// with the two execution modes (Pine Script / PineTS JavaScript), library actions, the
// «Adaptar con IA» prompt and a console that shows the engine's real errors.
import type * as Monaco from 'monaco-editor';
import type { IndicatorHandle } from '@luxalgo/vela';
import { registerLegendAction, registerWidgetAction, registerWidgetAttachment, type WidgetContext } from '@luxalgo/vela/plugin';
import { VERSIONS } from '../app/app';
import { downloadText, load, pickFile, save } from '../app/storage';
import { btn, confirmDialog, fmtDate, h, icon, pickDialog, promptDialog } from '../app/ui';
import { AI_LINKS, copyAiPrompt } from './ai-prompt';
import { BLANK_JS, BLANK_PINE } from './examples';
import * as lib from './library';
import { stopScripts } from './sandbox';
import {
    LANGUAGE_LABEL,
    addScript,
    appScripts,
    dataWarning,
    ensureConsent,
    libraryIdOf,
    macroNote,
    modeProblem,
    parseMeta,
    updateScript,
    type ScriptLanguage,
} from './scripts';

interface EditorDoc {
    libId?: string;
    name: string;
    language: ScriptLanguage;
    source: string;
    linkedId?: string;
}

type LogKind = 'info' | 'ok' | 'warn' | 'error';

let monacoReady: Promise<typeof Monaco> | null = null;
function loadMonaco(): Promise<typeof Monaco> {
    monacoReady ??= import('./monaco-setup').then((m) => m.setupMonaco());
    return monacoReady;
}

const MIN_H = 160;

class PineEditor {
    readonly root: HTMLElement;
    private undock: ReturnType<WidgetContext['dockStrip']> | null = null;
    private monaco: typeof Monaco | null = null;
    private editor: Monaco.editor.IStandaloneCodeEditor | null = null;
    private doc: EditorDoc;
    private savedSource: string;
    private lastError: string | null = null;
    private maximized = false;
    private hiddenByFullscreen = false;
    private readonly nameEl: HTMLElement;
    private readonly dirtyEl: HTMLElement;
    private readonly modeSel: HTMLSelectElement;
    private readonly codeEl: HTMLElement;
    private readonly consoleEl: HTMLElement;
    private readonly linkEl: HTMLElement;
    private readonly fallback: HTMLTextAreaElement;
    private errorSub: (() => void) | null = null;
    private saveTimer = 0;

    constructor(private readonly ctx: WidgetContext) {
        const stored = load<EditorDoc | null>('editorDoc', null);
        this.doc = stored && typeof stored.source === 'string' ? stored : { name: 'Mi indicador', language: 'pine', source: BLANK_PINE };
        this.savedSource = this.doc.libId ? (lib.getScript(this.doc.libId)?.source ?? '') : '';

        this.nameEl = h('span.oc-ed-name', { title: 'Nombre del script' });
        this.dirtyEl = h('span.oc-ed-dirty', { title: 'Cambios sin guardar en la biblioteca', text: '●' });
        this.linkEl = h('span.oc-ed-link');
        this.modeSel = h('select.oc-select', { 'aria-label': 'Modo de ejecución', 'data-testid': 'editor-mode' });
        for (const lang of ['pine', 'pinets-js'] as ScriptLanguage[]) this.modeSel.append(h('option', { value: lang, text: LANGUAGE_LABEL[lang] }));
        this.modeSel.addEventListener('change', () => this.setLanguage(this.modeSel.value as ScriptLanguage));

        this.codeEl = h('div.oc-ed-code', { 'data-testid': 'editor-code' });
        this.fallback = h('textarea.oc-ed-fallback', { spellcheck: 'false', 'aria-label': 'Código' });
        this.consoleEl = h('div.oc-ed-console', { role: 'log', 'aria-live': 'polite', 'data-testid': 'editor-console' });

        const resize = h('div.oc-ed-resize', { title: 'Arrastra para cambiar la altura' });
        this.wireResize(resize);

        const bar = h(
            'div.oc-ed-bar',
            {},
            h('div.oc-ed-group', {}, icon('oc-code'), this.nameEl, this.dirtyEl, this.modeSel, this.linkEl),
            h(
                'div.oc-ed-group',
                {},
                btn('Nuevo script', { text: 'Nuevo', onClick: () => void this.newDoc(), testid: 'ed-new' }),
                btn('Abrir de «Mis indicadores»', { text: 'Abrir', onClick: () => void this.openFromLibrary(), testid: 'ed-open' }),
                btn('Guardar en «Mis indicadores» (Ctrl+S)', { text: 'Guardar', onClick: () => void this.saveToLibrary(), testid: 'ed-save' }),
                btn('Duplicar como un script nuevo', { text: 'Duplicar', onClick: () => void this.duplicate() }),
                btn('Renombrar', { text: 'Renombrar', onClick: () => void this.rename() }),
                btn('Importar archivo .pine / .js', { text: 'Importar', onClick: () => void this.importFiles() }),
                btn('Exportar a archivo', { text: 'Exportar', onClick: () => this.exportFile() }),
            ),
            h(
                'div.oc-ed-group',
                {},
                btn('Ejecutar: agrega o actualiza el indicador vinculado (Ctrl+Enter)', { icon: 'oc-play', text: 'Ejecutar', cls: 'oc-btn-primary', onClick: () => void this.run(), testid: 'ed-run' }),
                btn('Agregar una instancia nueva al gráfico', { icon: 'oc-plus', text: 'Agregar al gráfico', onClick: () => void this.addNew(), testid: 'ed-add' }),
                btn('Actualizar el indicador vinculado con este código', { text: 'Actualizar indicador', onClick: () => void this.updateLinked(), testid: 'ed-update' }),
                btn('Eliminar del gráfico el indicador vinculado', { icon: 'oc-trash', text: 'Eliminar del gráfico', onClick: () => this.removeLinked(), testid: 'ed-remove' }),
                btn('Detener la ejecución de scripts de este modo', { icon: 'oc-stop', text: 'Detener', onClick: () => this.stop(), testid: 'ed-stop' }),
            ),
            h(
                'div.oc-ed-group',
                {},
                btn('Copia un prompt para convertir este código a PineTS con una IA', { icon: 'oc-ai', text: 'Adaptar con IA', cls: 'oc-btn-ai', onClick: () => void this.adaptWithAi(), testid: 'ed-ai' }),
                btn('Abrir ChatGPT en una pestaña nueva', { text: 'ChatGPT', onClick: () => window.open(AI_LINKS.chatgpt, '_blank', 'noopener,noreferrer') }),
                btn('Abrir Claude en una pestaña nueva', { text: 'Claude', onClick: () => window.open(AI_LINKS.claude, '_blank', 'noopener,noreferrer') }),
            ),
            h(
                'div.oc-ed-group.oc-ed-right',
                {},
                btn('Maximizar / restaurar', { text: '⤢', onClick: () => this.toggleMaximize() }),
                btn('Ocultar editor', { text: '✕', onClick: () => this.close(), testid: 'ed-close' }),
            ),
        );

        const main = h('div.oc-ed-main', {}, this.codeEl, this.consoleEl);
        this.root = h('div.oc-editor', { 'data-testid': 'pine-editor' }, resize, bar, main);
        this.root.style.height = `${Math.max(MIN_H, load<number>('editorHeight', 300))}px`;
        this.root.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void this.run();
            } else if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
                e.preventDefault();
                void this.saveToLibrary();
            }
        });
        this.paintHeader();
        this.log('info', `Editor listo · PineTS ${VERSIONS.pinets}. Modo «Pine Script»: v5/v6 nativo. Modo «PineTS (JavaScript)»: requiere tu permiso y corre aislado.`);

        ctx.fullscreen.onDidChange((on) => {
            if (on && this.isOpen) {
                this.hiddenByFullscreen = true;
                this.detach();
            } else if (!on && this.hiddenByFullscreen) {
                this.hiddenByFullscreen = false;
                this.attach();
            }
        });
    }

    get isOpen(): boolean {
        return this.undock !== null;
    }

    // ── Docking ─────────────────────────────────────────────────────────────────────
    private attach(): void {
        if (this.undock) return;
        this.undock = this.ctx.dockStrip(this.root, { position: 'above-bottombar' });
        if (this.maximized) this.undock.cover(true);
        void this.ensureEditor();
        requestAnimationFrame(() => this.editor?.layout());
    }

    private detach(): void {
        this.undock?.();
        this.undock = null;
    }

    open(): void {
        this.attach();
        save('editorOpen', true);
        setTimeout(() => this.editor?.focus(), 50);
    }

    close(): void {
        this.persistDoc();
        this.detach();
        save('editorOpen', false);
    }

    toggle(): void {
        if (this.isOpen) this.close();
        else this.open();
    }

    private toggleMaximize(): void {
        this.maximized = !this.maximized;
        this.undock?.cover(this.maximized);
        requestAnimationFrame(() => this.editor?.layout());
    }

    private wireResize(handle: HTMLElement): void {
        handle.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const startY = e.clientY;
            const startH = this.root.getBoundingClientRect().height;
            const move = (ev: PointerEvent): void => {
                const next = Math.min(window.innerHeight - 160, Math.max(MIN_H, startH + (startY - ev.clientY)));
                this.root.style.height = `${next}px`;
                this.editor?.layout();
            };
            const up = (): void => {
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
                save('editorHeight', Math.round(this.root.getBoundingClientRect().height));
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
        });
    }

    // ── Monaco ──────────────────────────────────────────────────────────────────────
    private async ensureEditor(): Promise<void> {
        if (this.editor || this.monaco) return;
        this.codeEl.append(h('div.oc-ed-loading', { text: 'Cargando editor…' }));
        try {
            const monaco = await loadMonaco();
            this.monaco = monaco;
            this.codeEl.replaceChildren();
            this.editor = monaco.editor.create(this.codeEl, {
                value: this.doc.source,
                language: this.monacoLanguage(),
                theme: document.documentElement.dataset.ocTheme === 'light' ? 'oc-light' : 'oc-dark',
                automaticLayout: true,
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, 'Courier New', monospace",
                tabSize: 4,
                insertSpaces: true,
                scrollBeyondLastLine: false,
                renderWhitespace: 'selection',
                lineNumbers: 'on',
                wordWrap: 'off',
                fixedOverflowWidgets: true,
            });
            this.editor.onDidChangeModelContent(() => {
                this.doc.source = this.editor!.getValue();
                this.paintHeader();
                window.clearTimeout(this.saveTimer);
                this.saveTimer = window.setTimeout(() => this.persistDoc(), 600);
            });
            new MutationObserver(() => {
                monaco.editor.setTheme(document.documentElement.dataset.ocTheme === 'light' ? 'oc-light' : 'oc-dark');
            }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-oc-theme'] });
        } catch (err) {
            // Monaco failed to load: keep a plain textarea so the editor still works.
            console.error('[editor] Monaco no cargó', err);
            this.codeEl.replaceChildren(this.fallback);
            this.fallback.value = this.doc.source;
            this.fallback.addEventListener('input', () => {
                this.doc.source = this.fallback.value;
                this.paintHeader();
                this.persistDoc();
            });
            this.log('warn', 'No se pudo cargar Monaco; se usa un editor de texto simple.');
        }
    }

    private monacoLanguage(): string {
        return this.doc.language === 'pinets-js' ? 'javascript' : 'pine';
    }

    private source(): string {
        if (this.editor) return this.editor.getValue();
        if (this.fallback.isConnected) return this.fallback.value;
        return this.doc.source;
    }

    private setSource(source: string): void {
        this.doc.source = source;
        if (this.editor) {
            const model = this.editor.getModel();
            if (model && this.monaco) this.monaco.editor.setModelLanguage(model, this.monacoLanguage());
            this.editor.setValue(source);
        } else this.fallback.value = source;
        this.clearMarkers();
    }

    private setLanguage(language: ScriptLanguage): void {
        this.doc.language = language;
        const model = this.editor?.getModel();
        if (model && this.monaco) this.monaco.editor.setModelLanguage(model, this.monacoLanguage());
        this.paintHeader();
        this.persistDoc();
        const problem = modeProblem(this.source(), language);
        if (problem) this.log('warn', problem);
    }

    // ── Document state ─────────────────────────────────────────────────────────────
    private persistDoc(): void {
        this.doc.source = this.source();
        save('editorDoc', this.doc);
    }

    private loadDoc(doc: EditorDoc): void {
        this.doc = { ...doc };
        this.savedSource = doc.libId ? (lib.getScript(doc.libId)?.source ?? '') : '';
        this.modeSel.value = doc.language;
        this.setSource(doc.source);
        this.lastError = null;
        this.paintHeader();
        this.persistDoc();
        if (!this.isOpen) this.open();
    }

    private linked(): IndicatorHandle | null {
        if (!this.doc.linkedId) return null;
        return this.ctx.chart.indicators().find((i) => i.id === this.doc.linkedId) ?? null;
    }

    private paintHeader(): void {
        this.nameEl.textContent = this.doc.name;
        this.modeSel.value = this.doc.language;
        const dirty = this.doc.libId ? this.source() !== this.savedSource : true;
        this.dirtyEl.style.visibility = dirty ? 'visible' : 'hidden';
        const l = this.linked();
        this.linkEl.textContent = l ? `vinculado: ${parseMeta(l.source ?? '').title}` : 'sin vincular al gráfico';
        this.linkEl.classList.toggle('on', !!l);
    }

    private async confirmDiscard(): Promise<boolean> {
        const dirty = this.doc.libId ? this.source() !== this.savedSource : this.source().trim() !== '' && this.source() !== BLANK_PINE && this.source() !== BLANK_JS;
        if (!dirty) return true;
        return confirmDialog(this.ctx.host, 'Cambios sin guardar', `«${this.doc.name}» tiene cambios que no guardaste en «Mis indicadores». ¿Descartarlos?`, 'Descartar', true);
    }

    // ── Console ─────────────────────────────────────────────────────────────────────
    log(kind: LogKind, text: string): void {
        const t = new Date().toLocaleTimeString('es', { hour12: false });
        const prefix = { info: 'ℹ', ok: '✔', warn: '⚠', error: '✖' }[kind];
        const line = h(`div.oc-log.oc-log-${kind}`, {}, h('span.oc-log-time', { text: t }), h('span', { text: `${prefix} ${text}` }));
        this.consoleEl.append(line);
        while (this.consoleEl.childElementCount > 200) this.consoleEl.firstElementChild?.remove();
        this.consoleEl.scrollTop = this.consoleEl.scrollHeight;
    }

    private clearMarkers(): void {
        const model = this.editor?.getModel();
        if (model && this.monaco) this.monaco.editor.setModelMarkers(model, 'oc', []);
    }

    private reportError(prefix: string, message: string): void {
        this.lastError = message;
        const pos = /\bat (\d+):(\d+)\b/.exec(message) ?? /\bline (\d+)(?:[:, ]+col(?:umn)? (\d+))?/i.exec(message) ?? /\blínea (\d+)/i.exec(message);
        const where = pos ? ` (línea ${pos[1]}${pos[2] ? `, columna ${pos[2]}` : ''})` : '';
        this.log('error', `${prefix}${where}: ${message}`);
        const model = this.editor?.getModel();
        if (model && this.monaco && pos) {
            const line = Math.min(model.getLineCount(), Math.max(1, Number(pos[1])));
            const col = pos[2] ? Math.max(1, Number(pos[2])) : 1;
            this.monaco.editor.setModelMarkers(model, 'oc', [
                { severity: this.monaco.MarkerSeverity.Error, message, startLineNumber: line, startColumn: col, endLineNumber: line, endColumn: model.getLineMaxColumn(line) },
            ]);
            this.editor?.revealLineInCenter(line);
        }
        if (/is not a function|is not defined|not supported|unsupported|no soportad/i.test(message)) {
            this.log('info', 'Parece una función que PineTS no soporta. Puedes usar «Adaptar con IA» para generar una versión compatible.');
        }
    }

    private watch(handle: IndicatorHandle): void {
        this.errorSub?.();
        const offErr = handle.on('error', ({ error }) => {
            if (handle.id === this.doc.linkedId) this.reportError('Error de ejecución', error.message);
        });
        const offRun = this.ctx.chart.on('script:run', (run) => {
            if (run.id !== handle.id) return;
            for (const w of run.warnings ?? []) this.log('warn', `Aviso del motor${w.method ? ` (${w.method})` : ''}: ${w.message}`);
        });
        this.errorSub = () => {
            offErr();
            offRun();
        };
    }

    // ── Run actions ─────────────────────────────────────────────────────────────────
    private async gate(source: string): Promise<boolean> {
        const problem = modeProblem(source, this.doc.language);
        if (problem) {
            this.reportError('No se puede ejecutar', problem);
            return false;
        }
        if (this.doc.language === 'pinets-js' && !(await ensureConsent(this.ctx.host, source, parseMeta(source).title))) {
            this.log('warn', 'Ejecución cancelada: no se dio permiso para ejecutar JavaScript.');
            return false;
        }
        return true;
    }

    async run(): Promise<void> {
        if (this.linked()) return this.updateLinked();
        return this.addNew();
    }

    async addNew(): Promise<void> {
        const source = this.source();
        this.clearMarkers();
        if (!(await this.gate(source))) return;
        const title = parseMeta(source).title;
        this.log('info', `Ejecutando «${title}» (${LANGUAGE_LABEL[this.doc.language]})…`);
        const t0 = performance.now();
        const res = await addScript(this.ctx.chart, source, { language: this.doc.language, libId: this.doc.libId });
        if (!res.ok || !res.handle) {
            this.reportError('Error', res.error ?? 'desconocido');
            return;
        }
        this.lastError = null;
        this.doc.linkedId = res.handle.id;
        this.watch(res.handle);
        this.persistDoc();
        this.paintHeader();
        this.ctx.stateChanged();
        this.log('ok', `«${title}» agregado al gráfico en ${Math.round(performance.now() - t0)} ms.`);
        this.logDataNotes(source);
    }

    /** What the script asks for that the app lacks, and which macro series are approximations. */
    private logDataNotes(source: string): void {
        const missing = dataWarning(source);
        if (missing) this.log('warn', missing);
        const approx = macroNote(source, true);
        if (approx) this.log('info', approx);
    }

    async updateLinked(): Promise<void> {
        const handle = this.linked();
        if (!handle) {
            this.log('warn', 'No hay un indicador vinculado en este gráfico. Usa «Ejecutar» o «Agregar al gráfico».');
            return;
        }
        if ((handle.language ?? 'pine') !== this.doc.language) {
            this.log('warn', `El indicador vinculado corre en modo «${LANGUAGE_LABEL[(handle.language as ScriptLanguage) ?? 'pine']}». Para cambiar de modo, agrégalo como instancia nueva.`);
            return;
        }
        const source = this.source();
        this.clearMarkers();
        if (!(await this.gate(source))) return;
        this.log('info', 'Actualizando el indicador vinculado…');
        const res = await updateScript(handle, source);
        if (!res.ok) {
            this.reportError('Error al actualizar (sigue corriendo la versión anterior)', res.error ?? 'desconocido');
            return;
        }
        this.lastError = null;
        this.ctx.stateChanged();
        this.paintHeader();
        this.log('ok', `Indicador «${parseMeta(source).title}» actualizado.`);
        this.logDataNotes(source);
    }

    removeLinked(): void {
        const handle = this.linked();
        if (!handle) {
            this.log('warn', 'No hay un indicador vinculado en este gráfico.');
            return;
        }
        handle.remove();
        this.doc.linkedId = undefined;
        this.errorSub?.();
        this.persistDoc();
        this.paintHeader();
        this.ctx.stateChanged();
        this.log('ok', 'Indicador eliminado del gráfico.');
    }

    stop(): void {
        const lang = this.doc.language;
        const n = stopScripts(lang, 'Ejecución detenida por el usuario.');
        const linked = this.linked();
        if (linked) linked.setVisible(false);
        // The unit is shared by the scripts of this mode: restart the others in a fresh one.
        for (const h of appScripts(this.ctx.chart)) {
            if (h.id === linked?.id || (h.language ?? 'pine') !== lang || !h.visible) continue;
            h.setVisible(false);
            h.setVisible(true);
        }
        this.log(n ? 'ok' : 'info', n ? `Ejecución detenida (${LANGUAGE_LABEL[lang]}). El indicador vinculado quedó oculto; vuelve a mostrarlo o pulsa «Ejecutar».` : 'No había ejecuciones activas en este modo.');
    }

    // ── Library actions ─────────────────────────────────────────────────────────────
    async newDoc(language?: ScriptLanguage): Promise<void> {
        if (!(await this.confirmDiscard())) return;
        const lang = language ?? this.doc.language;
        this.loadDoc({ name: lang === 'pine' ? 'Mi indicador' : 'Mi indicador JS', language: lang, source: lang === 'pine' ? BLANK_PINE : BLANK_JS });
        this.log('info', 'Script nuevo.');
    }

    async openFromLibrary(): Promise<void> {
        const pick = await pickDialog(this.ctx.host, 'Abrir de «Mis indicadores»', lib.scripts(), (s) => ({
            label: `${s.favorite ? '★ ' : ''}${s.name}`,
            detail: `${LANGUAGE_LABEL[s.language]} · ${s.category} · ${fmtDate(s.updatedAt)}`,
        }));
        if (pick) await this.openLibraryScript(pick.id);
    }

    async openLibraryScript(id: string, linkedId?: string): Promise<void> {
        const s = lib.getScript(id);
        if (!s) return;
        if (this.doc.libId !== id && !(await this.confirmDiscard())) return;
        this.loadDoc({ libId: s.id, name: s.name, language: s.language, source: s.source, linkedId });
        this.log('info', `Abierto «${s.name}».`);
    }

    /** Open the code behind a chart indicator (legend action). */
    async openIndicator(handle: { id: string; source?: string; language?: string; title: string }): Promise<void> {
        if (!handle.source) return;
        if (!(await this.confirmDiscard())) return;
        const libId = libraryIdOf(handle.id);
        const libScript = libId ? lib.getScript(libId) : undefined;
        this.loadDoc({
            libId: libScript?.id,
            name: libScript?.name ?? parseMeta(handle.source).title,
            language: handle.language === 'pinets-js' ? 'pinets-js' : 'pine',
            source: handle.source,
            linkedId: handle.id,
        });
        this.log('info', `Editando el código de «${parseMeta(handle.source).title}» (vinculado al gráfico).`);
    }

    async saveToLibrary(): Promise<void> {
        const source = this.source();
        if (this.doc.libId && lib.getScript(this.doc.libId)) {
            lib.updateScript(this.doc.libId, { source, language: this.doc.language, name: this.doc.name });
        } else {
            const name = await promptDialog(this.ctx.host, 'Guardar en «Mis indicadores»', 'Nombre', this.doc.name === 'Mi indicador' ? parseMeta(source).title : this.doc.name);
            if (!name) return;
            const s = lib.createScript({ name, source, language: this.doc.language, category: parseMeta(source).kind === 'strategy' ? 'Estrategias' : 'Otros' });
            this.doc.libId = s.id;
            this.doc.name = s.name;
        }
        this.savedSource = source;
        this.persistDoc();
        this.paintHeader();
        this.log('ok', `Guardado en «Mis indicadores» como «${this.doc.name}».`);
        this.ctx.toast(`Guardado: ${this.doc.name}`, 'success');
    }

    async duplicate(): Promise<void> {
        const name = await promptDialog(this.ctx.host, 'Duplicar script', 'Nombre de la copia', `${this.doc.name} (copia)`);
        if (!name) return;
        const s = lib.createScript({ name, source: this.source(), language: this.doc.language });
        this.loadDoc({ libId: s.id, name: s.name, language: s.language, source: s.source });
        this.log('ok', `Copia creada: «${s.name}».`);
    }

    async rename(): Promise<void> {
        const name = await promptDialog(this.ctx.host, 'Renombrar script', 'Nombre', this.doc.name);
        if (!name) return;
        this.doc.name = name;
        if (this.doc.libId) lib.updateScript(this.doc.libId, { name });
        this.persistDoc();
        this.paintHeader();
        this.log('ok', `Renombrado a «${name}».`);
    }

    async importFiles(): Promise<void> {
        const files = await pickFile('.pine,.txt,.js,.ts', true);
        let last: lib.LibraryScript | null = null;
        for (const f of files) {
            if (f.size > 2_000_000) {
                this.log('error', `«${f.name}» es demasiado grande (máx. 2 MB).`);
                continue;
            }
            const source = await f.text();
            const language = lib.languageOfFile(f.name, source);
            last = lib.createScript({ name: f.name.replace(/\.(pine|txt|js|ts)$/i, ''), source, language });
            this.log('ok', `Importado «${f.name}» (${LANGUAGE_LABEL[language]}) en «Mis indicadores».`);
        }
        if (last) await this.openLibraryScript(last.id);
    }

    exportFile(): void {
        downloadText(lib.safeFileName(this.doc.name) + lib.fileExtension(this.doc.language), this.source());
        this.log('ok', 'Archivo exportado.');
    }

    async adaptWithAi(): Promise<void> {
        const ok = await copyAiPrompt(this.source(), this.lastError);
        if (ok) {
            this.log('ok', 'Prompt «Adaptar con IA» copiado al portapapeles (incluye versión de PineTS, error y código). Pégalo en ChatGPT o Claude; luego pega aquí el código devuelto y usa el modo «PineTS (JavaScript)» si te devuelve JavaScript.');
            this.ctx.toast('Prompt copiado al portapapeles', 'success');
        } else {
            this.log('error', 'No se pudo copiar al portapapeles.');
        }
    }
}

let current: PineEditor | null = null;
export const editor = (): PineEditor | null => current;

export function registerEditor(): void {
    registerWidgetAttachment({
        id: 'oc.editor',
        mount(ctx) {
            current = new PineEditor(ctx);
            if (load<boolean>('editorOpen', false)) setTimeout(() => current?.open(), 0);
            return () => {
                current?.close();
                current = null;
            };
        },
    });
    registerWidgetAction({
        id: 'oc.editor',
        target: 'topbar',
        align: 'left',
        icon: 'oc-code',
        label: 'Editor Pine',
        run: () => current?.toggle(),
    });
    registerLegendAction({
        id: 'oc.edit-code',
        icon: 'oc-code',
        tooltip: 'Editar código',
        order: -10,
        when: (ind) => typeof ind.source === 'string',
        run: (_ctx, ind) => void current?.openIndicator(ind),
    });
}
