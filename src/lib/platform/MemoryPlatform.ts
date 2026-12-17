import type {
  NotificationOptions,
  Platform,
  SaveTextOptions,
  TextFileContent,
  WindowController,
} from './Platform';
import { decodeTextFile, encodeTextFile } from './textFile';

export class MemoryWindowController implements WindowController {
  minimized = false;
  maximized = false;
  closed = false;

  async minimize(): Promise<void> {
    this.minimized = true;
  }

  async toggleMaximize(): Promise<void> {
    this.maximized = !this.maximized;
  }

  async isMaximized(): Promise<boolean> {
    return this.maximized;
  }

  async close(): Promise<void> {
    this.closed = true;
  }
}

/**
 * In-memory Platform implementation for domain tests and browser-based UI
 * development. It deliberately has no implicit access to the host filesystem.
 */
export class MemoryPlatform implements Platform {
  readonly kind = 'memory' as const;
  readonly window = new MemoryWindowController();
  readonly notifications: NotificationOptions[] = [];
  readonly openedExternal: string[] = [];
  readonly openFileQueue: Array<string | null> = [];
  readonly saveFileQueue: Array<string | null> = [];
  readonly openFolderQueue: Array<string | null> = [];
  private readonly files = new Map<string, Uint8Array>();

  constructor(initialFiles: Record<string, string | Uint8Array> = {}) {
    for (const [path, content] of Object.entries(initialFiles)) {
      this.files.set(
        path,
        typeof content === 'string'
          ? new TextEncoder().encode(content)
          : content,
      );
    }
  }

  async openFileDialog(): Promise<string | null> {
    return this.openFileQueue.shift() ?? null;
  }

  async saveFileDialog(): Promise<string | null> {
    return this.saveFileQueue.shift() ?? null;
  }

  async openFolderDialog(): Promise<string | null> {
    return this.openFolderQueue.shift() ?? null;
  }

  async readTextFile(path: string): Promise<TextFileContent> {
    const bytes = this.files.get(path);
    if (!bytes) throw new Error(`File not found: ${path}`);
    return decodeTextFile(path, bytes);
  }

  async writeTextFile(
    path: string,
    content: string,
    options: SaveTextOptions = {},
  ): Promise<void> {
    this.files.set(path, encodeTextFile(content, options));
  }

  async notify(options: NotificationOptions): Promise<void> {
    this.notifications.push(options);
  }

  async openExternal(url: string): Promise<void> {
    this.openedExternal.push(url);
  }
}
