import { writable, type Readable } from 'svelte/store';
import type { EditorState } from '@codemirror/state';
import type { LineEnding, TextFileContent } from '../platform';
import { createDocumentEditorState } from '../editor/createDocumentEditorState';
import {
  spellcheckCompartment,
  spellcheckExtension,
  type SpellcheckLanguage,
  type SpellcheckWordChecker,
} from '../editor/spellcheck';
import { editorContent } from '../editor/editorContent';
import {
  focusModeCompartment,
  focusModeExtension,
  typewriterModeCompartment,
  typewriterModeExtension,
} from '../editor/writingModes';
import { isPathInside, joinPath } from '../files/paths';

export type DocumentId = string;
export type ExternalFileStatus = 'present' | 'changed' | 'missing';

export interface DocumentSnapshot {
  id: DocumentId;
  name: string;
  path: string | null;
  dirty: boolean;
  externalStatus: ExternalFileStatus;
  hasBom: boolean;
  lineEnding: LineEnding;
  scrollTop: number;
  scrollLeft: number;
}

export interface DocumentManagerSnapshot {
  documents: readonly DocumentSnapshot[];
  activeId: DocumentId | null;
}

interface DocumentRecord {
  id: DocumentId;
  name: string;
  path: string | null;
  state: EditorState;
  savedContent: string;
  hasBom: boolean;
  lineEnding: LineEnding;
  externalStatus: ExternalFileStatus;
  scrollTop: number;
  scrollLeft: number;
}

export interface DocumentManagerOptions {
  idFactory?: () => DocumentId;
}

export type CloseDocumentResult = 'closed' | 'dirty';

export interface RestoreDocumentInput {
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

let fallbackDocumentId = 0;

export class DocumentManager implements Readable<DocumentManagerSnapshot> {
  private readonly records = new Map<DocumentId, DocumentRecord>();
  private readonly store = writable<DocumentManagerSnapshot>({
    documents: [],
    activeId: null,
  });
  private readonly idFactory: () => DocumentId;
  private activeId: DocumentId | null = null;
  private untitledCounter = 0;
  private writingModes = { focus: false, typewriter: false };
  private spellcheck = {
    enabled: false,
    language: 'es' as SpellcheckLanguage,
    checkWords: ((words: readonly string[]) =>
      Promise.resolve(words.map(() => true))) as SpellcheckWordChecker,
  };

  constructor(options: DocumentManagerOptions = {}) {
    this.idFactory =
      options.idFactory ??
      (() =>
        globalThis.crypto?.randomUUID?.() ??
        `document-${++fallbackDocumentId}`);
    this.syncStore();
  }

  readonly subscribe = this.store.subscribe;

  getSnapshot(): DocumentManagerSnapshot {
    return this.toSnapshot();
  }

  getDocument(id: DocumentId): DocumentSnapshot | undefined {
    const record = this.records.get(id);
    return record ? this.toDocumentSnapshot(record) : undefined;
  }

  findByPath(path: string): DocumentSnapshot | undefined {
    const record = [...this.records.values()].find(
      (candidate) => candidate.path === path,
    );
    return record ? this.toDocumentSnapshot(record) : undefined;
  }

  getActiveDocument(): DocumentSnapshot | undefined {
    return this.activeId ? this.getDocument(this.activeId) : undefined;
  }

  getEditorState(id: DocumentId): EditorState {
    const record = this.requireRecord(id);
    return record.state;
  }

  getSavedContent(id: DocumentId): string {
    return this.requireRecord(id).savedContent;
  }

  isDirty(id: DocumentId): boolean {
    const record = this.requireRecord(id);
    return editorContent(record.state) !== record.savedContent;
  }

  createUntitled(): DocumentSnapshot {
    this.untitledCounter += 1;
    const id = this.idFactory();
    const state = this.createState(id, '', 'LF');
    const record: DocumentRecord = {
      id,
      name: `Untitled-${this.untitledCounter}`,
      path: null,
      state,
      savedContent: '',
      hasBom: false,
      lineEnding: 'LF',
      externalStatus: 'present',
      scrollTop: 0,
      scrollLeft: 0,
    };

    this.records.set(id, record);
    this.activeId = id;
    this.syncStore();
    return this.toDocumentSnapshot(record);
  }

  openDocument(file: TextFileContent): DocumentSnapshot {
    const existing = [...this.records.values()].find(
      (record) => record.path === file.path,
    );
    if (existing) {
      this.activeId = existing.id;
      this.syncStore();
      return this.toDocumentSnapshot(existing);
    }

    const id = this.idFactory();
    const state = this.createState(id, file.content, file.lineEnding);
    const record: DocumentRecord = {
      id,
      name: fileNameFromPath(file.path),
      path: file.path,
      state,
      savedContent: file.content,
      hasBom: file.hasBom,
      lineEnding: file.lineEnding,
      externalStatus: 'present',
      scrollTop: 0,
      scrollLeft: 0,
    };

    this.records.set(id, record);
    this.activeId = id;
    this.syncStore();
    return this.toDocumentSnapshot(record);
  }

  activate(id: DocumentId): void {
    this.requireRecord(id);
    if (this.activeId === id) return;
    this.activeId = id;
    this.syncStore();
  }

  activateNext(): void {
    this.activateRelative(1);
  }

  activatePrevious(): void {
    this.activateRelative(-1);
  }

  updateEditorState(id: DocumentId, state: EditorState): void {
    const record = this.requireRecord(id);
    record.state = state;
    this.syncStore();
  }

  setScroll(id: DocumentId, scrollTop: number, scrollLeft: number): void {
    const record = this.requireRecord(id);
    record.scrollTop = Math.max(0, scrollTop);
    record.scrollLeft = Math.max(0, scrollLeft);
  }

  close(id: DocumentId): CloseDocumentResult {
    if (this.isDirty(id)) return 'dirty';
    this.remove(id);
    return 'closed';
  }

  forceClose(id: DocumentId): void {
    this.requireRecord(id);
    this.remove(id);
  }

  markSaved(
    id: DocumentId,
    options: { path?: string; hasBom?: boolean; lineEnding?: LineEnding } = {},
  ): void {
    const record = this.requireRecord(id);
    if (options.path !== undefined) {
      record.path = options.path;
      record.name = fileNameFromPath(options.path);
    }
    if (options.hasBom !== undefined) record.hasBom = options.hasBom;
    if (options.lineEnding !== undefined)
      record.lineEnding = options.lineEnding;
    record.savedContent = editorContent(record.state);
    record.externalStatus = 'present';
    this.syncStore();
  }

  replaceFromDisk(id: DocumentId, file: TextFileContent): void {
    const record = this.requireRecord(id);
    record.path = file.path;
    record.name = fileNameFromPath(file.path);
    record.state = this.createState(id, file.content, file.lineEnding);
    record.savedContent = file.content;
    record.hasBom = file.hasBom;
    record.lineEnding = file.lineEnding;
    record.externalStatus = 'present';
    this.syncStore();
  }

  restoreDocument(input: RestoreDocumentInput): DocumentSnapshot {
    if (this.records.has(input.id)) {
      throw new Error(`Document already exists: ${input.id}`);
    }

    const record: DocumentRecord = {
      id: input.id,
      name: input.name,
      path: input.path,
      state: this.createState(input.id, input.content, input.lineEnding),
      savedContent: input.savedContent,
      hasBom: input.hasBom,
      lineEnding: input.lineEnding,
      externalStatus: input.externalStatus,
      scrollTop: input.scrollTop,
      scrollLeft: input.scrollLeft,
    };

    this.records.set(input.id, record);
    if (!this.activeId) this.activeId = input.id;
    this.syncStore();
    return this.toDocumentSnapshot(record);
  }

  restoreActiveDocument(id: DocumentId | null): void {
    this.activeId = id && this.records.has(id) ? id : null;
    this.syncStore();
  }

  setExternalStatus(id: DocumentId, status: ExternalFileStatus): void {
    const record = this.requireRecord(id);
    record.externalStatus = status;
    this.syncStore();
  }

  setSpellcheck(
    enabled: boolean,
    language: SpellcheckLanguage,
    checkWords: SpellcheckWordChecker,
  ): void {
    if (
      this.spellcheck.enabled === enabled &&
      this.spellcheck.language === language &&
      this.spellcheck.checkWords === checkWords
    ) {
      return;
    }
    this.spellcheck = { enabled, language, checkWords };
    for (const record of this.records.values()) {
      record.state = record.state.update({
        effects: spellcheckCompartment.reconfigure(
          enabled ? spellcheckExtension({ language, checkWords }) : [],
        ),
      }).state;
    }
    this.syncStore();
  }

  setWritingModes(modes: { focus?: boolean; typewriter?: boolean }): void {
    const next = {
      focus: modes.focus ?? this.writingModes.focus,
      typewriter: modes.typewriter ?? this.writingModes.typewriter,
    };
    if (
      next.focus === this.writingModes.focus &&
      next.typewriter === this.writingModes.typewriter
    ) {
      return;
    }

    this.writingModes = next;
    for (const record of this.records.values()) {
      record.state = record.state.update({
        effects: [
          focusModeCompartment.reconfigure(focusModeExtension(next.focus)),
          typewriterModeCompartment.reconfigure(
            typewriterModeExtension(next.typewriter),
          ),
        ],
      }).state;
    }
    this.syncStore();
  }

  renamePath(oldPath: string, newPath: string): void {
    let changed = false;

    for (const record of this.records.values()) {
      if (!record.path) continue;
      if (record.path === oldPath) {
        record.path = newPath;
        record.name = fileNameFromPath(newPath);
        changed = true;
      } else if (isPathInside(oldPath, record.path)) {
        const relative = record.path
          .slice(oldPath.length)
          .replace(/^[/\\]/, '');
        record.path = joinPath(newPath, relative);
        record.name = fileNameFromPath(record.path);
        changed = true;
      }
    }

    if (changed) this.syncStore();
  }

  markMissingUnder(path: string): void {
    let changed = false;
    for (const record of this.records.values()) {
      if (record.path && isPathInside(path, record.path)) {
        record.externalStatus = 'missing';
        changed = true;
      }
    }
    if (changed) this.syncStore();
  }

  private createState(
    id: DocumentId,
    content: string,
    lineEnding: LineEnding,
  ): EditorState {
    return createDocumentEditorState({
      content,
      lineEnding,
      focusMode: this.writingModes.focus,
      typewriterMode: this.writingModes.typewriter,
      spellcheck: this.spellcheck.enabled
        ? spellcheckExtension({
            language: this.spellcheck.language,
            checkWords: this.spellcheck.checkWords,
          })
        : [],
      onUpdate: (state) => {
        const record = this.records.get(id);
        if (!record) return;
        record.state = state;
        this.syncStore();
      },
    });
  }

  private activateRelative(direction: 1 | -1): void {
    const ids = [...this.records.keys()];
    if (ids.length === 0) return;
    if (!this.activeId || !ids.includes(this.activeId)) {
      this.activeId = direction === 1 ? ids[0] : ids[ids.length - 1];
      this.syncStore();
      return;
    }
    const currentIndex = ids.indexOf(this.activeId);
    const nextIndex = (currentIndex + direction + ids.length) % ids.length;
    this.activeId = ids[nextIndex];
    this.syncStore();
  }

  private remove(id: DocumentId): void {
    const ids = [...this.records.keys()];
    const index = ids.indexOf(id);
    this.records.delete(id);

    if (this.activeId === id) {
      const nextId = ids[index + 1] ?? ids[index - 1] ?? null;
      this.activeId = nextId && this.records.has(nextId) ? nextId : null;
    }

    this.syncStore();
  }

  private requireRecord(id: DocumentId): DocumentRecord {
    const record = this.records.get(id);
    if (!record) throw new Error(`Unknown document: ${id}`);
    return record;
  }

  private syncStore(): void {
    this.store.set(this.toSnapshot());
  }

  private toSnapshot(): DocumentManagerSnapshot {
    return {
      documents: [...this.records.values()].map((record) =>
        this.toDocumentSnapshot(record),
      ),
      activeId: this.activeId,
    };
  }

  private toDocumentSnapshot(record: DocumentRecord): DocumentSnapshot {
    return {
      id: record.id,
      name: record.name,
      path: record.path,
      dirty: editorContent(record.state) !== record.savedContent,
      externalStatus: record.externalStatus,
      hasBom: record.hasBom,
      lineEnding: record.lineEnding,
      scrollTop: record.scrollTop,
      scrollLeft: record.scrollLeft,
    };
  }
}

export function fileNameFromPath(path: string): string {
  return path.split(/[\\/]/).pop() || path;
}
