import type { DocumentManager } from '../documents';
import type { Platform } from '../platform';
import { parentPath } from './paths';

export interface ExternalChangeServiceOptions {
  onError?: (error: unknown) => void;
}

/**
 * Watches the parent directories of open files and refreshes their external
 * status. It never reloads or overwrites editor content.
 */
export class ExternalChangeService {
  private readonly watched = new Map<string, () => void>();
  private unsubscribe: (() => void) | null = null;
  private started = false;
  private reconcilePromise: Promise<void> = Promise.resolve();

  constructor(
    private readonly documents: DocumentManager,
    private readonly platform: Platform,
    private readonly options: ExternalChangeServiceOptions = {},
  ) {}

  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    this.unsubscribe = this.documents.subscribe(() => this.scheduleReconcile());
    await this.reconcilePromise;
  }

  async stop(): Promise<void> {
    this.started = false;
    this.unsubscribe?.();
    this.unsubscribe = null;
    await this.reconcilePromise;

    for (const unwatch of this.watched.values()) {
      unwatch();
    }
    this.watched.clear();
  }

  private scheduleReconcile(): void {
    this.reconcilePromise = this.reconcilePromise
      .then(() => this.reconcile())
      .catch((error) => this.options.onError?.(error));
  }

  private async reconcile(): Promise<void> {
    if (!this.started) return;

    const desired = new Set<string>();
    for (const document of this.documents.getSnapshot().documents) {
      if (document.path) desired.add(parentPath(document.path));
    }

    for (const [path, unwatch] of this.watched) {
      if (desired.has(path)) continue;
      unwatch();
      this.watched.delete(path);
    }

    for (const path of desired) {
      if (this.watched.has(path)) continue;
      try {
        const unwatch = await this.platform.watch(path, (event) => {
          void this.handleWatchEvent(event.paths);
        });
        if (!this.started) {
          unwatch();
          continue;
        }
        this.watched.set(path, unwatch);
      } catch (error) {
        this.options.onError?.(error);
      }
    }
  }

  private async handleWatchEvent(paths: readonly string[]): Promise<void> {
    for (const document of this.documents.getSnapshot().documents) {
      if (!document.path) continue;
      const parent = parentPath(document.path);
      if (!paths.includes(document.path) && !paths.includes(parent)) continue;
      await this.refresh(document.id, document.path);
    }
  }

  private async refresh(id: string, path: string): Promise<void> {
    try {
      const disk = await this.platform.readTextFile(path);
      const savedContent = this.documents.getSavedContent(id);
      this.documents.setExternalStatus(
        id,
        disk.content === savedContent ? 'present' : 'changed',
      );
    } catch {
      this.documents.setExternalStatus(id, 'missing');
    }
  }
}
