import { writable, type Readable } from 'svelte/store';
import type { Platform } from '../platform';
import { baseName } from '../files/paths';

export type RecentKind = 'file' | 'folder';

export interface RecentEntry {
  path: string;
  name: string;
  kind: RecentKind;
  lastOpenedAt: string;
}

export interface RecentsState {
  entries: readonly RecentEntry[];
  loaded: boolean;
}

const STORAGE_KEY = 'recents';
const MAX_ENTRIES = 30;

export class RecentsService implements Readable<RecentsState> {
  private readonly store = writable<RecentsState>({
    entries: [],
    loaded: false,
  });
  private state: RecentsState = { entries: [], loaded: false };
  readonly ready: Promise<void>;

  constructor(
    private readonly platform: Platform,
    private readonly storageKey = STORAGE_KEY,
  ) {
    this.ready = this.load();
  }

  readonly subscribe = this.store.subscribe;

  getSnapshot(): RecentsState {
    return this.state;
  }

  async addFile(path: string): Promise<void> {
    await this.add('file', path);
  }

  async addFolder(path: string): Promise<void> {
    await this.add('folder', path);
  }

  async remove(path: string): Promise<void> {
    await this.ready;
    this.setState({
      entries: this.state.entries.filter((entry) => entry.path !== path),
    });
    await this.persist();
  }

  async clear(): Promise<void> {
    await this.ready;
    this.setState({ entries: [] });
    await this.persist();
  }

  private async load(): Promise<void> {
    try {
      const stored = await this.platform.readJson<unknown>(this.storageKey);
      this.setState({ entries: parseEntries(stored), loaded: true });
    } catch {
      this.setState({ entries: [], loaded: true });
    }
  }

  private async add(kind: RecentKind, path: string): Promise<void> {
    await this.ready;
    const entry: RecentEntry = {
      path,
      name: baseName(path),
      kind,
      lastOpenedAt: new Date().toISOString(),
    };
    const entries = [
      entry,
      ...this.state.entries.filter(
        (candidate) => !(candidate.path === path && candidate.kind === kind),
      ),
    ].slice(0, MAX_ENTRIES);

    this.setState({ entries });
    await this.persist();
  }

  private async persist(): Promise<void> {
    await this.platform.writeJson(this.storageKey, this.state.entries);
  }

  private setState(patch: Partial<RecentsState>): void {
    this.state = { ...this.state, ...patch };
    this.store.set(this.state);
  }
}

function parseEntries(value: unknown): RecentEntry[] {
  if (!Array.isArray(value)) return [];

  const entries: RecentEntry[] = [];
  const seen = new Set<string>();
  for (const candidate of value) {
    if (typeof candidate !== 'object' || candidate === null) continue;
    const { path, kind, lastOpenedAt } = candidate as Record<string, unknown>;
    if (typeof path !== 'string' || typeof lastOpenedAt !== 'string') continue;
    if (kind !== 'file' && kind !== 'folder') continue;

    const key = `${kind}:${path}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({ path, name: baseName(path), kind, lastOpenedAt });
  }

  return entries
    .sort((left, right) => right.lastOpenedAt.localeCompare(left.lastOpenedAt))
    .slice(0, MAX_ENTRIES);
}
