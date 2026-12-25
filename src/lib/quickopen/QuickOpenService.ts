import type { DirectoryEntry } from '../platform';
import type { DocumentId, DocumentManager } from '../documents';
import type { FileTreeService } from '../files/FileTreeService';
import type { RecentsService } from '../recents';

export type QuickOpenKind = 'tab' | 'recent-file' | 'recent-folder' | 'file';

export interface QuickOpenItem {
  id: string;
  kind: QuickOpenKind;
  title: string;
  subtitle: string;
  path?: string;
  documentId?: DocumentId;
}

const MARKDOWN_EXTENSIONS = /\.(md|markdown|txt)$/i;

export class QuickOpenService {
  constructor(
    private readonly documents: DocumentManager,
    private readonly recents: RecentsService,
    private readonly fileTree: FileTreeService,
  ) {}

  async collect(limit = 5000): Promise<QuickOpenItem[]> {
    await this.recents.ready;

    const items: QuickOpenItem[] = [];
    const seenPaths = new Set<string>();

    for (const document of this.documents.getSnapshot().documents) {
      items.push({
        id: `tab:${document.id}`,
        kind: 'tab',
        title: document.name,
        subtitle: document.path ?? 'Untitled document',
        path: document.path ?? undefined,
        documentId: document.id,
      });
      if (document.path) seenPaths.add(document.path);
    }

    for (const entry of this.recents.getSnapshot().entries) {
      if (seenPaths.has(entry.path)) continue;
      items.push({
        id: `recent:${entry.kind}:${entry.path}`,
        kind: entry.kind === 'folder' ? 'recent-folder' : 'recent-file',
        title: entry.name,
        subtitle: entry.path,
        path: entry.path,
      });
      seenPaths.add(entry.path);
    }

    const files = await this.fileTree.collectFiles(limit);
    for (const file of files) {
      if (seenPaths.has(file.path) || !MARKDOWN_EXTENSIONS.test(file.path))
        continue;
      items.push(fileItem(file));
      seenPaths.add(file.path);
    }

    return items;
  }
}

function fileItem(file: DirectoryEntry): QuickOpenItem {
  return {
    id: `file:${file.path}`,
    kind: 'file',
    title: file.name,
    subtitle: file.path,
    path: file.path,
  };
}
