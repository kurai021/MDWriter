import type {
  DirectoryEntry,
  FileWatchEvent,
  NotificationOptions,
  Platform,
  SaveTextOptions,
  TextFileContent,
  WindowController,
} from './Platform';
import { decodeTextFile, encodeTextFile } from './textFile';
import { baseName, isPathInside, joinPath, parentPath } from '../files/paths';

export class MemoryWindowController implements WindowController {
  minimized = false;
  maximized = false;
  closed = false;
  private readonly closeHandlers = new Set<() => void | Promise<void>>();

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

  async onCloseRequested(
    handler: () => void | Promise<void>,
  ): Promise<() => void> {
    this.closeHandlers.add(handler);
    return () => this.closeHandlers.delete(handler);
  }

  async requestClose(): Promise<void> {
    for (const handler of this.closeHandlers) {
      await handler();
    }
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
  readonly trashed: string[] = [];
  readonly directories = new Set<string>(['/']);
  private readonly files = new Map<string, Uint8Array>();
  private readonly json = new Map<string, unknown>();
  private readonly watchers = new Map<
    string,
    Set<(event: FileWatchEvent) => void>
  >();

  get watcherCount(): number {
    return this.watchers.size;
  }

  constructor(initialFiles: Record<string, string | Uint8Array> = {}) {
    for (const [path, content] of Object.entries(initialFiles)) {
      this.files.set(
        path,
        typeof content === 'string'
          ? new TextEncoder().encode(content)
          : content,
      );
      this.ensureParentDirectories(path);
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

  async readFile(path: string): Promise<Uint8Array> {
    const bytes = this.files.get(path);
    if (!bytes) throw new Error(`File not found: ${path}`);
    return new Uint8Array(bytes);
  }

  async readAsset(path: string): Promise<Uint8Array> {
    return this.readFile(path);
  }

  async grantDocumentPath(): Promise<void> {}

  async onOpenFiles(): Promise<() => void> {
    return () => undefined;
  }

  async takeInitialFiles(): Promise<string[]> {
    return [];
  }

  async writeTextFile(
    path: string,
    content: string,
    options: SaveTextOptions = {},
  ): Promise<void> {
    this.files.set(path, encodeTextFile(content, options));
    this.ensureParentDirectories(path);
  }

  async readDirectory(path: string): Promise<DirectoryEntry[]> {
    const normalized = normalizeDirectory(path);
    if (!this.directories.has(normalized)) {
      throw new Error(`Directory not found: ${path}`);
    }

    const entries = new Map<string, DirectoryEntry>();
    for (const directory of this.directories) {
      if (directory !== normalized && parentPath(directory) === normalized) {
        entries.set(directory, {
          name: baseName(directory),
          path: directory,
          kind: 'directory',
        });
      }
    }
    for (const filePath of this.files.keys()) {
      if (parentPath(filePath) === normalized) {
        entries.set(filePath, {
          name: baseName(filePath),
          path: filePath,
          kind: 'file',
        });
      }
    }

    return [...entries.values()].sort(compareEntries);
  }

  async createDirectory(path: string): Promise<void> {
    if (await this.exists(path))
      throw new Error(`Path already exists: ${path}`);
    if (!this.directories.has(parentPath(path))) {
      throw new Error(`Parent directory not found: ${parentPath(path)}`);
    }
    this.directories.add(path);
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    if (await this.exists(newPath))
      throw new Error(`Path already exists: ${newPath}`);

    if (this.files.has(oldPath)) {
      const content = this.files.get(oldPath);
      if (!content) throw new Error(`File not found: ${oldPath}`);
      this.files.delete(oldPath);
      this.files.set(newPath, content);
      this.ensureParentDirectories(newPath);
      return;
    }

    if (!this.directories.has(oldPath))
      throw new Error(`Path not found: ${oldPath}`);

    const directories = [...this.directories].filter(
      (directory) => directory === oldPath || isPathInside(oldPath, directory),
    );
    for (const directory of directories) {
      this.directories.delete(directory);
    }
    for (const directory of directories) {
      const relative = directory.slice(oldPath.length).replace(/^[/\\]/, '');
      this.directories.add(relative ? joinPath(newPath, relative) : newPath);
    }

    const files = [...this.files.keys()].filter((path) =>
      isPathInside(oldPath, path),
    );
    for (const filePath of files) {
      const content = this.files.get(filePath);
      if (!content) continue;
      const relative = filePath.slice(oldPath.length).replace(/^[/\\]/, '');
      this.files.delete(filePath);
      this.files.set(joinPath(newPath, relative), content);
    }
  }

  async exists(path: string): Promise<boolean> {
    return this.files.has(path) || this.directories.has(path);
  }

  async moveToTrash(path: string): Promise<void> {
    if (!(await this.exists(path))) throw new Error(`Path not found: ${path}`);

    this.trashed.push(path);
    this.files.delete(path);
    this.directories.delete(path);

    for (const filePath of [...this.files.keys()]) {
      if (isPathInside(path, filePath)) this.files.delete(filePath);
    }
    for (const directory of [...this.directories]) {
      if (isPathInside(path, directory)) this.directories.delete(directory);
    }
  }

  async checkSpellWords(words: readonly string[]): Promise<boolean[]> {
    return words.map(() => true);
  }

  async notify(options: NotificationOptions): Promise<void> {
    this.notifications.push(options);
  }

  async openExternal(url: string): Promise<void> {
    this.openedExternal.push(url);
  }

  async readJson<T>(key: string): Promise<T | undefined> {
    return this.json.get(key) as T | undefined;
  }

  async writeJson<T>(key: string, value: T): Promise<void> {
    this.json.set(key, JSON.parse(JSON.stringify(value)) as T);
  }

  async watch(
    paths: string | string[],
    onChange: (event: FileWatchEvent) => void,
  ): Promise<() => void> {
    const watchedPaths = Array.isArray(paths) ? paths : [paths];
    for (const path of watchedPaths) {
      const listeners = this.watchers.get(path) ?? new Set();
      listeners.add(onChange);
      this.watchers.set(path, listeners);
    }

    return () => {
      for (const path of watchedPaths) {
        const listeners = this.watchers.get(path);
        listeners?.delete(onChange);
        if (listeners?.size === 0) this.watchers.delete(path);
      }
    };
  }

  emitWatch(paths: string[]): void {
    for (const [watchedPath, listeners] of this.watchers) {
      if (
        !paths.some(
          (path) => path === watchedPath || isPathInside(watchedPath, path),
        )
      ) {
        continue;
      }
      for (const listener of listeners) {
        listener({ paths });
      }
    }
  }

  private ensureParentDirectories(path: string): void {
    let parent = parentPath(path);
    while (parent && !this.directories.has(parent)) {
      this.directories.add(parent);
      const next = parentPath(parent);
      if (next === parent) break;
      parent = next;
    }
  }
}

function normalizeDirectory(path: string): string {
  if (path === '/' || path === '\\') return path;
  return path.replace(/[/\\]+$/, '');
}

function compareEntries(left: DirectoryEntry, right: DirectoryEntry): number {
  if (left.kind === 'directory' && right.kind !== 'directory') return -1;
  if (left.kind !== 'directory' && right.kind === 'directory') return 1;
  return left.name.localeCompare(right.name);
}
