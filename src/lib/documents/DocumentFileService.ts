import type { FileDialogFilter, Platform } from '../platform';
import { editorContent } from '../editor/editorContent';
import {
  DocumentManager,
  type DocumentId,
  type DocumentSnapshot,
} from './DocumentManager';

export const MARKDOWN_FILE_FILTER: FileDialogFilter = {
  name: 'Markdown',
  extensions: ['md', 'markdown', 'txt'],
};

export type SaveResult = 'saved' | 'cancelled';

export class DocumentFileService {
  constructor(
    private readonly manager: DocumentManager,
    private readonly platform: Platform,
  ) {}

  newDocument(): DocumentSnapshot {
    return this.manager.createUntitled();
  }

  async openFile(): Promise<DocumentSnapshot | null> {
    const path = await this.platform.openFileDialog([MARKDOWN_FILE_FILTER]);
    if (!path) return null;
    return this.openPath(path);
  }

  async openPath(path: string): Promise<DocumentSnapshot> {
    const existing = this.manager.findByPath(path);
    if (existing) {
      this.manager.activate(existing.id);
      return existing;
    }

    await this.platform.grantDocumentPath(path);
    try {
      const file = await this.platform.readTextFile(path);
      return this.manager.openDocument(file);
    } catch (error) {
      throw new Error(`Could not open ${path}: ${errorMessage(error)}`, {
        cause: error,
      });
    }
  }

  async openFolder(): Promise<string | null> {
    return this.platform.openFolderDialog();
  }

  async save(id: DocumentId): Promise<SaveResult> {
    const document = this.manager.getDocument(id);
    if (!document) throw new Error(`Unknown document: ${id}`);
    if (!document.path) return this.saveAs(id);

    await this.writeDocument(id, document.path);
    return 'saved';
  }

  async saveAs(id: DocumentId): Promise<SaveResult> {
    const document = this.manager.getDocument(id);
    if (!document) throw new Error(`Unknown document: ${id}`);

    const defaultPath = document.path ?? suggestedFileName(document.name);
    const selectedPath = await this.platform.saveFileDialog(defaultPath, [
      MARKDOWN_FILE_FILTER,
    ]);
    if (!selectedPath) return 'cancelled';

    const existing = this.manager.findByPath(selectedPath);
    if (existing && existing.id !== id) {
      throw new Error(`File is already open in another tab: ${selectedPath}`);
    }

    await this.writeDocument(id, selectedPath);
    return 'saved';
  }

  async saveAll(): Promise<number> {
    let saved = 0;
    for (const document of this.manager.getSnapshot().documents) {
      if (!document.dirty) continue;
      const result = await this.save(document.id);
      if (result === 'saved') saved += 1;
    }
    return saved;
  }

  private async writeDocument(id: DocumentId, path: string): Promise<void> {
    const document = this.manager.getDocument(id);
    if (!document) throw new Error(`Unknown document: ${id}`);

    try {
      await this.platform.writeTextFile(
        path,
        editorContent(this.manager.getEditorState(id)),
        {
          hasBom: document.hasBom,
          lineEnding: document.lineEnding,
        },
      );
      this.manager.markSaved(id, { path });
    } catch (error) {
      throw new Error(`Could not save ${path}: ${errorMessage(error)}`, {
        cause: error,
      });
    }
  }
}

export function suggestedFileName(name: string): string {
  if (/\.[a-z0-9]+$/i.test(name)) return name;
  return `${name || 'untitled'}.md`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
