import { open, save } from '@tauri-apps/plugin-dialog';
import {
  exists,
  mkdir,
  readFile,
  readDir,
  rename,
  watch,
  writeFile,
} from '@tauri-apps/plugin-fs';
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from '@tauri-apps/plugin-notification';
import { openUrl } from '@tauri-apps/plugin-opener';
import { LazyStore } from '@tauri-apps/plugin-store';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { join } from '@tauri-apps/api/path';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type {
  DirectoryEntry,
  FileDialogFilter,
  FileWatchEvent,
  NotificationOptions,
  Platform,
  SaveTextOptions,
  TextFileContent,
  WindowController,
} from './Platform';
import {
  assertAllowedExternalUrl,
  decodeTextFile,
  encodeTextFile,
} from './textFile';

class TauriWindowController implements WindowController {
  private readonly currentWindow = getCurrentWindow();
  private closeRequested = false;

  minimize(): Promise<void> {
    return this.currentWindow.minimize();
  }

  async toggleMaximize(): Promise<void> {
    await this.currentWindow.toggleMaximize();
  }

  isMaximized(): Promise<boolean> {
    return this.currentWindow.isMaximized();
  }

  close(): Promise<void> {
    return this.currentWindow.close();
  }

  onCloseRequested(handler: () => void | Promise<void>): Promise<() => void> {
    return this.currentWindow.onCloseRequested(async (event) => {
      event.preventDefault();
      if (this.closeRequested) return;

      this.closeRequested = true;
      try {
        await handler();
      } finally {
        try {
          await invoke('exit_app');
        } catch (error) {
          this.closeRequested = false;
          throw error;
        }
      }
    });
  }
}

export class TauriPlatform implements Platform {
  readonly kind = 'tauri' as const;
  readonly window: WindowController = new TauriWindowController();
  private readonly store = new LazyStore('settings.json', { autoSave: false });

  async openFileDialog(
    filters: FileDialogFilter[] = [],
  ): Promise<string | null> {
    const selected = await open({
      multiple: false,
      directory: false,
      filters,
    });

    if (typeof selected !== 'string') return null;
    await this.grantDocumentPath(selected);
    return selected;
  }

  async saveFileDialog(
    defaultPath?: string,
    filters: FileDialogFilter[] = [],
  ): Promise<string | null> {
    const selected = await save({ defaultPath, filters });
    if (selected) await this.allowDocumentDirectory(selected);
    return selected;
  }

  async openFolderDialog(): Promise<string | null> {
    const selected = await open({
      multiple: false,
      directory: true,
      recursive: true,
    });

    return typeof selected === 'string' ? selected : null;
  }

  async readTextFile(path: string): Promise<TextFileContent> {
    return decodeTextFile(path, await readFile(path));
  }

  async readFile(path: string): Promise<Uint8Array> {
    return readFile(path);
  }

  async grantDocumentPath(path: string): Promise<void> {
    await invoke('allow_opened_document', { path });
  }

  async onOpenFiles(handler: (paths: string[]) => void): Promise<() => void> {
    const unlisten = await listen<string[]>('mdwriter://open-files', (event) =>
      handler(event.payload),
    );
    const unlistenDrop = await getCurrentWindow().onDragDropEvent((event) => {
      if (event.payload.type === 'drop') {
        handler(event.payload.paths);
      }
    });
    return () => {
      unlisten();
      unlistenDrop();
    };
  }

  takeInitialFiles(): Promise<string[]> {
    return invoke<string[]>('take_initial_files');
  }

  async readAsset(path: string, documentPath: string): Promise<Uint8Array> {
    await invoke('allow_document_asset', { path, documentPath });
    return readFile(path);
  }

  async writeTextFile(
    path: string,
    content: string,
    options: SaveTextOptions = {},
  ): Promise<void> {
    await writeFile(path, encodeTextFile(content, options));
  }

  async readDirectory(path: string): Promise<DirectoryEntry[]> {
    const entries = await readDir(path);
    const result: DirectoryEntry[] = await Promise.all(
      entries.map(async (entry): Promise<DirectoryEntry> => ({
        name: entry.name,
        path: await join(path, entry.name),
        kind: entry.isDirectory
          ? 'directory'
          : entry.isSymlink
            ? 'symlink'
            : 'file',
      })),
    );

    return result.sort(compareEntries);
  }

  async createDirectory(path: string): Promise<void> {
    await mkdir(path);
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    await rename(oldPath, newPath);
  }

  async exists(path: string): Promise<boolean> {
    return exists(path);
  }

  async moveToTrash(path: string): Promise<void> {
    await invoke('move_to_trash', { path });
  }

  checkSpellWords(
    words: readonly string[],
    language: 'en' | 'es',
  ): Promise<boolean[]> {
    return invoke<boolean[]>('spellcheck_words', { words, language });
  }

  async notify(options: NotificationOptions): Promise<void> {
    let granted = await isPermissionGranted();
    if (!granted) {
      granted = (await requestPermission()) === 'granted';
    }
    if (granted) {
      sendNotification(options);
    }
  }

  async openExternal(rawUrl: string): Promise<void> {
    const url = assertAllowedExternalUrl(rawUrl);
    await openUrl(url.toString());
  }

  async readJson<T>(key: string): Promise<T | undefined> {
    return this.store.get<T>(key);
  }

  async writeJson<T>(key: string, value: T): Promise<void> {
    await this.store.set(key, value);
    await this.store.save();
  }

  async watch(
    paths: string | string[],
    onChange: (event: FileWatchEvent) => void,
  ): Promise<() => void> {
    return watch(paths, (event) => onChange({ paths: event.paths }), {
      delayMs: 250,
      recursive: false,
    });
  }

  private async allowDocumentDirectory(path: string): Promise<void> {
    await invoke('allow_document_directory', { path });
  }
}

function compareEntries(left: DirectoryEntry, right: DirectoryEntry): number {
  if (left.kind === 'directory' && right.kind !== 'directory') return -1;
  if (left.kind !== 'directory' && right.kind === 'directory') return 1;
  return left.name.localeCompare(right.name);
}
