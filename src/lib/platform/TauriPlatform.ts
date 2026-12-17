import { open, save } from '@tauri-apps/plugin-dialog';
import { readFile, writeFile } from '@tauri-apps/plugin-fs';
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from '@tauri-apps/plugin-notification';
import { openUrl } from '@tauri-apps/plugin-opener';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type {
  FileDialogFilter,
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
}

export class TauriPlatform implements Platform {
  readonly kind = 'tauri' as const;
  readonly window: WindowController = new TauriWindowController();

  async openFileDialog(
    filters: FileDialogFilter[] = [],
  ): Promise<string | null> {
    const selected = await open({
      multiple: false,
      directory: false,
      filters,
    });

    return typeof selected === 'string' ? selected : null;
  }

  saveFileDialog(
    defaultPath?: string,
    filters: FileDialogFilter[] = [],
  ): Promise<string | null> {
    return save({ defaultPath, filters });
  }

  async openFolderDialog(): Promise<string | null> {
    const selected = await open({
      multiple: false,
      directory: true,
    });

    return typeof selected === 'string' ? selected : null;
  }

  async readTextFile(path: string): Promise<TextFileContent> {
    return decodeTextFile(path, await readFile(path));
  }

  async writeTextFile(
    path: string,
    content: string,
    options: SaveTextOptions = {},
  ): Promise<void> {
    await writeFile(path, encodeTextFile(content, options));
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
}
