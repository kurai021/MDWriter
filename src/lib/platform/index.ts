export type {
  FileDialogFilter,
  LineEnding,
  NotificationOptions,
  Platform,
  SaveTextOptions,
  TextFileContent,
  WindowController,
} from './Platform';
export { TauriPlatform } from './TauriPlatform';
export { MemoryPlatform, MemoryWindowController } from './MemoryPlatform';
export {
  assertAllowedExternalUrl,
  decodeTextFile,
  detectLineEnding,
  encodeTextFile,
} from './textFile';
