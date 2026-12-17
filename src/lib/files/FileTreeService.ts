import { writable, type Readable } from 'svelte/store';
import type { DirectoryEntry, Platform } from '../platform';
import { suggestedFileName } from '../documents/DocumentFileService';
import {
  isHiddenSystemEntry,
  joinPath,
  parentPath,
  validateEntryName,
} from '../files/paths';

export interface FileTreeState {
  root: string | null;
  entries: Readonly<Record<string, readonly DirectoryEntry[]>>;
  expanded: readonly string[];
  loading: readonly string[];
  error: string | null;
}

const EMPTY_STATE: FileTreeState = {
  root: null,
  entries: {},
  expanded: [],
  loading: [],
  error: null,
};

export class FileTreeService implements Readable<FileTreeState> {
  private readonly store = writable<FileTreeState>(EMPTY_STATE);
  private state: FileTreeState = EMPTY_STATE;
  private readonly pendingLoads = new Map<string, Promise<void>>();

  constructor(private readonly platform: Platform) {}

  readonly subscribe = this.store.subscribe;

  getSnapshot(): FileTreeState {
    return this.state;
  }

  async openFolder(): Promise<string | null> {
    const selected = await this.platform.openFolderDialog();
    if (!selected) return null;
    await this.openPath(selected);
    return selected;
  }

  async openPath(path: string): Promise<void> {
    if (this.state.root === path && this.state.entries[path]) return;

    this.setState({
      root: path,
      entries: {},
      expanded: [path],
      loading: [],
      error: null,
    });
    await this.loadDirectory(path);
  }

  async toggle(path: string): Promise<void> {
    if (this.state.expanded.includes(path)) {
      this.setState({
        expanded: this.state.expanded.filter((candidate) => candidate !== path),
      });
      return;
    }

    this.setState({ expanded: [...this.state.expanded, path] });
    await this.loadDirectory(path);
  }

  async refresh(path: string): Promise<void> {
    const entries = { ...this.state.entries };
    delete entries[path];
    this.setState({ entries });
    await this.loadDirectory(path);
  }

  async createFile(parent: string, name: string): Promise<string> {
    const fileName = suggestedFileName(name);
    const path = this.pathForNewEntry(parent, fileName);
    await this.platform.writeTextFile(path, '');
    await this.refreshParent(parent);
    return path;
  }

  async createDirectory(parent: string, name: string): Promise<string> {
    const path = this.pathForNewEntry(parent, name);
    await this.platform.createDirectory(path);
    await this.refreshParent(parent);
    return path;
  }

  async rename(path: string, newName: string): Promise<string> {
    const validationError = validateEntryName(newName);
    if (validationError) throw new Error(validationError);

    const newPath = joinPath(parentPath(path), newName);
    if (await this.platform.exists(newPath)) {
      throw new Error(`A file or folder named ${newName} already exists.`);
    }

    await this.platform.rename(path, newPath);
    this.updateExpandedPaths(path, newPath);
    await this.refreshParent(parentPath(path));
    return newPath;
  }

  async moveToTrash(path: string): Promise<void> {
    await this.platform.moveToTrash(path);
    this.setState({
      expanded: this.state.expanded.filter(
        (candidate) => candidate !== path && !candidate.startsWith(`${path}/`),
      ),
      error: null,
    });
    await this.refreshParent(parentPath(path));
  }

  async collectFiles(limit = 5000): Promise<DirectoryEntry[]> {
    if (!this.state.root) return [];
    const files: DirectoryEntry[] = [];
    await this.walk(this.state.root, files, limit);
    return files;
  }

  private async walk(
    directory: string,
    files: DirectoryEntry[],
    limit: number,
  ): Promise<void> {
    if (files.length >= limit) return;

    const entries = await this.readEntries(directory);
    for (const entry of entries) {
      if (files.length >= limit) return;
      if (entry.kind === 'directory') {
        await this.walk(entry.path, files, limit);
      } else if (entry.kind === 'file') {
        files.push(entry);
      }
    }
  }

  private async readEntries(path: string): Promise<readonly DirectoryEntry[]> {
    const entries = await this.platform.readDirectory(path);
    return entries.filter((entry) => !isHiddenSystemEntry(entry.name));
  }

  private async loadDirectory(path: string): Promise<void> {
    if (this.state.entries[path]) return;
    const pending = this.pendingLoads.get(path);
    if (pending) return pending;

    const load = (async () => {
      this.setState({ loading: [...this.state.loading, path], error: null });
      try {
        const entries = await this.readEntries(path);
        this.setState({
          entries: { ...this.state.entries, [path]: entries },
          loading: this.state.loading.filter((candidate) => candidate !== path),
        });
      } catch (error) {
        this.setState({
          loading: this.state.loading.filter((candidate) => candidate !== path),
          error: errorMessage(error),
        });
        throw error;
      }
    })();

    this.pendingLoads.set(path, load);
    try {
      await load;
    } finally {
      this.pendingLoads.delete(path);
    }
  }

  private async refreshParent(path: string): Promise<void> {
    if (this.state.entries[path]) {
      await this.refresh(path);
    } else {
      await this.loadDirectory(path);
    }
  }

  private pathForNewEntry(parent: string, name: string): string {
    const validationError = validateEntryName(name);
    if (validationError) throw new Error(validationError);
    return joinPath(parent, name);
  }

  private updateExpandedPaths(oldPath: string, newPath: string): void {
    this.setState({
      expanded: this.state.expanded.map((candidate) => {
        if (candidate === oldPath) return newPath;
        if (candidate.startsWith(`${oldPath}/`)) {
          return `${newPath}${candidate.slice(oldPath.length)}`;
        }
        return candidate;
      }),
    });
  }

  private setState(patch: Partial<FileTreeState>): void {
    this.state = { ...this.state, ...patch };
    this.store.set(this.state);
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
