import type { Platform } from '../platform';
import {
  DocumentManager,
  type DocumentId,
  type ExternalFileStatus,
  type RestoreDocumentInput,
} from '../documents';
import type { LineEnding } from '../platform';
import { editorContent } from '../editor/editorContent';

export const RECOVERY_STORAGE_KEY = 'recovery';
const SNAPSHOT_VERSION = 1;

interface RecoveryDocument {
  id: DocumentId;
  name: string;
  path: string | null;
  content: string;
  savedContent: string;
  hasBom: boolean;
  lineEnding: LineEnding;
  scrollTop: number;
  scrollLeft: number;
  externalStatus: ExternalFileStatus;
}

interface RecoverySnapshot {
  version: number;
  savedAt: string;
  activeId: DocumentId | null;
  documents: RecoveryDocument[];
}

export interface RecoveryServiceOptions {
  debounceMs?: number;
  onError?: (error: unknown) => void;
}

export class RecoveryService {
  private readonly debounceMs: number;
  private readonly onError?: (error: unknown) => void;
  private pendingManager: DocumentManager | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly platform: Platform,
    options: RecoveryServiceOptions = {},
  ) {
    this.debounceMs = options.debounceMs ?? 500;
    this.onError = options.onError;
  }

  schedule(manager: DocumentManager): void {
    this.pendingManager = manager;
    if (this.timer) return;

    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush().catch((error) => this.onError?.(error));
    }, this.debounceMs);
  }

  async flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const manager = this.pendingManager;
    if (!manager) return;
    this.pendingManager = null;

    await this.platform.writeJson(RECOVERY_STORAGE_KEY, this.capture(manager));
  }

  async restore(manager: DocumentManager): Promise<boolean> {
    let stored: unknown;
    try {
      stored = await this.platform.readJson<unknown>(RECOVERY_STORAGE_KEY);
    } catch (error) {
      this.onError?.(error);
      return false;
    }

    const snapshot = parseSnapshot(stored);
    if (!snapshot) return false;

    for (const document of manager.getSnapshot().documents) {
      if (
        document.path === null &&
        !document.dirty &&
        editorContent(manager.getEditorState(document.id)).length === 0
      ) {
        manager.forceClose(document.id);
      }
    }

    for (const document of snapshot.documents) {
      const restored = await this.restoreDocument(document);
      if (!manager.getDocument(restored.id)) {
        manager.restoreDocument(restored);
      }
    }

    manager.restoreActiveDocument(snapshot.activeId);
    return true;
  }

  async clear(): Promise<void> {
    this.pendingManager = null;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    await this.platform.writeJson(RECOVERY_STORAGE_KEY, null);
  }

  private capture(manager: DocumentManager): RecoverySnapshot {
    const snapshot = manager.getSnapshot();
    return {
      version: SNAPSHOT_VERSION,
      savedAt: new Date().toISOString(),
      activeId: snapshot.activeId,
      documents: snapshot.documents.map((document) => ({
        id: document.id,
        name: document.name,
        path: document.path,
        content: editorContent(manager.getEditorState(document.id)),
        savedContent: manager.getSavedContent(document.id),
        hasBom: document.hasBom,
        lineEnding: document.lineEnding,
        scrollTop: document.scrollTop,
        scrollLeft: document.scrollLeft,
        externalStatus: document.externalStatus,
      })),
    };
  }

  private async restoreDocument(
    document: RecoveryDocument,
  ): Promise<RestoreDocumentInput> {
    if (!document.path) {
      return { ...document, externalStatus: 'present' };
    }

    try {
      const disk = await this.platform.readTextFile(document.path);
      const diskMatchesSaved = disk.content === document.savedContent;
      const wasClean = document.content === document.savedContent;

      return {
        ...document,
        content: wasClean ? disk.content : document.content,
        savedContent: diskMatchesSaved ? disk.content : document.savedContent,
        hasBom: wasClean && diskMatchesSaved ? disk.hasBom : document.hasBom,
        lineEnding:
          wasClean && diskMatchesSaved ? disk.lineEnding : document.lineEnding,
        externalStatus: diskMatchesSaved ? 'present' : 'changed',
      };
    } catch {
      return { ...document, externalStatus: 'missing' };
    }
  }
}

function parseSnapshot(value: unknown): RecoverySnapshot | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as Partial<RecoverySnapshot>;
  if (candidate.version !== SNAPSHOT_VERSION) return null;
  if (!Array.isArray(candidate.documents)) return null;

  const documents: RecoveryDocument[] = [];
  for (const entry of candidate.documents) {
    if (!isRecoveryDocument(entry)) return null;
    documents.push(entry);
  }

  return {
    version: SNAPSHOT_VERSION,
    savedAt: typeof candidate.savedAt === 'string' ? candidate.savedAt : '',
    activeId:
      typeof candidate.activeId === 'string' ? candidate.activeId : null,
    documents,
  };
}

function isRecoveryDocument(value: unknown): value is RecoveryDocument {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<RecoveryDocument>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    (typeof candidate.path === 'string' || candidate.path === null) &&
    typeof candidate.content === 'string' &&
    typeof candidate.savedContent === 'string' &&
    typeof candidate.hasBom === 'boolean' &&
    (candidate.lineEnding === 'LF' || candidate.lineEnding === 'CRLF') &&
    typeof candidate.scrollTop === 'number' &&
    typeof candidate.scrollLeft === 'number' &&
    ['present', 'changed', 'missing'].includes(candidate.externalStatus ?? '')
  );
}
