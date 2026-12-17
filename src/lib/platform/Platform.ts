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

export interface NotificationOptions {
  title: string;
  body?: string;
}

export interface WindowController {
  minimize(): Promise<void>;
  toggleMaximize(): Promise<void>;
  isMaximized(): Promise<boolean>;
  close(): Promise<void>;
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
  writeTextFile(
    path: string,
    content: string,
    options?: SaveTextOptions,
  ): Promise<void>;
  notify(options: NotificationOptions): Promise<void>;
  openExternal(url: string): Promise<void>;
  readonly window: WindowController;
}
