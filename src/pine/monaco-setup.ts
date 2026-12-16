// Lazily loaded (first time the editor opens): Monaco itself, its workers, the Pine language
// and the app's editor themes. Kept out of the main bundle so the chart starts fast.
// Monaco's own Spanish texts (context menu, find/replace, command palette, suggestions):
// they must be loaded before Monaco itself, so this import stays first.
import 'monaco-editor/nls/lang/es';
import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
import TsWorker from 'monaco-editor/language/typescript/ts.worker?worker';
import { defineEditorThemes, registerPineLanguage } from './pine-language';

export function setupMonaco(): typeof monaco {
    (self as unknown as { MonacoEnvironment: monaco.Environment }).MonacoEnvironment = {
        getWorker(_id: string, label: string) {
            return label === 'typescript' || label === 'javascript' ? new TsWorker() : new EditorWorker();
        },
    };
    registerPineLanguage(monaco);
    defineEditorThemes(monaco);
    return monaco;
}
