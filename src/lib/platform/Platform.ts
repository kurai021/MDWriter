export type LineEnding = 'LF' | 'CRLF';

export interface TextFileContent {
  path: string;
  content: string;
  hasBom: boolean;
  lineEnding: LineEnding;
}

export interface SaveTextOptions {
  hasBom?: boolean;
  lineEnding?: LineEnding;
}

export interface FileDialogFilter {
  name: string;
  extensions: string[];
}

export type FileKind = 'file' | 'directory' | 'symlink';

export interface DirectoryEntry {
  name: string;
  path: string;
  kind: FileKind;
}

export interface NotificationOptions {
  title: string;
  body?: string;
}

export interface FileWatchEvent {
  paths: string[];
}

export interface WindowController {
  minimize(): Promise<void>;
  toggleMaximize(): Promise<void>;
  isMaximized(): Promise<boolean>;
  close(): Promise<void>;
  onCloseRequested(handler: () => void | Promise<void>): Promise<() => void>;
}

/**
 * Native boundary used by the application. UI and domain code must not import
 * Tauri APIs directly, which keeps document behavior testable outside a
 * WebView and confines platform permissions to one layer.
 */
export interface Platform {
  readonly kind: 'tauri' | 'memory';
  openFileDialog(filters?: FileDialogFilter[]): Promise<string | null>;
  saveFileDialog(
    defaultPath?: string,
    filters?: FileDialogFilter[],
  ): Promise<string | null>;
  openFolderDialog(): Promise<string | null>;
  readTextFile(path: string): Promise<TextFileContent>;
  readFile(path: string): Promise<Uint8Array>;
  readAsset(path: string, documentPath: string): Promise<Uint8Array>;
  grantDocumentPath(path: string): Promise<void>;
  onOpenFiles(handler: (paths: string[]) => void): Promise<() => void>;
  takeInitialFiles(): Promise<string[]>;
  writeTextFile(
    path: string,
    content: string,
    options?: SaveTextOptions,
  ): Promise<void>;
  readDirectory(path: string): Promise<DirectoryEntry[]>;
  createDirectory(path: string): Promise<void>;
  rename(oldPath: string, newPath: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  moveToTrash(path: string): Promise<void>;
  notify(options: NotificationOptions): Promise<void>;
  checkSpellWords(
    words: readonly string[],
    language: 'en' | 'es',
  ): Promise<boolean[]>;
  openExternal(url: string): Promise<void>;
  readJson<T>(key: string): Promise<T | undefined>;
  writeJson<T>(key: string, value: T): Promise<void>;
  watch(
    paths: string | string[],
    onChange: (event: FileWatchEvent) => void,
  ): Promise<() => void>;
  readonly window: WindowController;
}
