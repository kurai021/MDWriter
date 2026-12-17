import { isTauri } from '@tauri-apps/api/core';
import { MemoryPlatform, TauriPlatform } from './index';
import type { Platform } from './Platform';

export function createPlatform(): Platform {
  return isTauri() ? new TauriPlatform() : new MemoryPlatform();
}
