<script lang="ts">
  import { onMount, tick } from 'svelte';
  import CommandPalette from './lib/components/CommandPalette.svelte';
  import PersonalDictionaryDialog from './lib/components/PersonalDictionaryDialog.svelte';
  import CloseDocumentDialog from './lib/components/CloseDocumentDialog.svelte';
  import DocumentEditor from './lib/components/DocumentEditor.svelte';
  import TabBar from './lib/components/TabBar.svelte';
  import ThemeSelector from './lib/components/ThemeSelector.svelte';
  import FontSelector from './lib/components/FontSelector.svelte';
  import {
    applyKeymapOverrides,
    attachKeymap,
    CommandRegistry,
    formatKeybinding,
    type CommandContext,
    type KeyBinding,
  } from './lib/commands';
  import {
    DocumentFileService,
    DocumentManager,
    type DocumentId,
    type DocumentManagerSnapshot,
  } from './lib/documents';
  import { createPlatform } from './lib/platform/createPlatform';
  import { PersonalDictionaryService } from './lib/preferences/PersonalDictionaryService';
  import type { Platform } from './lib/platform';
  import FileTree from './lib/files/FileTree.svelte';
  import { ExternalChangeService } from './lib/files/ExternalChangeService';
  import { FileTreeService } from './lib/files/FileTreeService';
  import RecentsPanel from './lib/recents/RecentsPanel.svelte';
  import { RecentsService, type RecentEntry } from './lib/recents';
  import QuickOpen from './lib/quickopen/QuickOpen.svelte';
  import { QuickOpenService, type QuickOpenItem } from './lib/quickopen';
  import { RecoveryService } from './lib/recovery';
  import { EditorCommandBridge } from './lib/editor/EditorCommandBridge';
  import { editorContent } from './lib/editor/editorContent';
  import { MARKDOWN_COMMANDS } from './lib/editor/markdownCommands';
  import MarkdownPreview from './lib/markdown/MarkdownPreview.svelte';
  import SplitView from './lib/components/SplitView.svelte';
  import HelpDialog from './lib/components/HelpDialog.svelte';
  import { HtmlExportService } from './lib/export';
  import { getWritingStatistics } from './lib/editor/writingStatistics';
  import {
    getActiveHeadingPosition,
    getMarkdownHeadings,
  } from './lib/editor/markdownOutline';
  import DocumentOutline from './lib/components/DocumentOutline.svelte';
  import {
    activeWritingMode,
    DEFAULT_PREFERENCES,
    PreferencesService,
    writingModePatch,
    type Preferences,
    type EditorFontPreference,
    type ReadingFontPreference,
    EDITOR_FONT_OPTIONS,
    READING_FONT_OPTIONS,
    type ThemePreference,
    type WritingMode,
  } from './lib/preferences';

  interface Props {
    platform?: Platform;
  }

  let { platform = createPlatform() }: Props = $props();

  const manager = new DocumentManager();
  const fileService = $derived(new DocumentFileService(manager, platform));
  const fileTree = $derived(new FileTreeService(platform));
  const recents = $derived(new RecentsService(platform));
  const quickOpenService = $derived(
    new QuickOpenService(manager, recents, fileTree),
  );
  const editorCommands = new EditorCommandBridge();
  const preferencesService = $derived(new PreferencesService(platform));
  const personalDictionary = $derived(new PersonalDictionaryService(platform));
  const htmlExport = $derived(new HtmlExportService(platform));
  manager.createUntitled();

  let snapshot = $state<DocumentManagerSnapshot>(manager.getSnapshot());
  let prefs = $state<Preferences>(DEFAULT_PREFERENCES);
  let draftEditorFont = $state<EditorFontPreference>(DEFAULT_PREFERENCES.editorFont);
  let draftReadingFont = $state<ReadingFontPreference>(DEFAULT_PREFERENCES.readingFont);
  let draftFontSize = $state(DEFAULT_PREFERENCES.fontSize);
  let personalWords = $state<readonly string[]>([]);
  let personalDictionaryOpen = $state(false);
  let preferencesOpen = $state(false);
  let spellingContext = $state<{ word: string; x: number; y: number } | null>(
    null,
  );
  let paletteOpen = $state(false);
  let quickOpenOpen = $state(false);
  let helpOpen = $state(false);
  let quickOpenItems = $state<QuickOpenItem[]>([]);
  let quickOpenLoading = $state(false);
  let sidebarOpen = $state(true);
  let sidebarView = $state<'files' | 'recents' | 'outline'>('outline');
  let activeFolder = $state<string | null>(null);
  let fileError = $state('');
  let closeRequest = $state<{ id: DocumentId; name: string } | null>(null);

  const recovery = $derived(
    new RecoveryService(platform, {
      onError: (error) => {
        fileError = errorMessage(error);
      },
    }),
  );
  const externalChanges = $derived(
    new ExternalChangeService(manager, platform, {
      onError: (error) => {
        fileError = errorMessage(error);
      },
    }),
  );

  const activeDocument = $derived(
    snapshot.documents.find((document) => document.id === snapshot.activeId),
  );
  const writingStats = $derived.by(() => {
    if (!activeDocument) return null;
    const state = manager.getEditorState(activeDocument.id);
    const selection = state.selection.main;
    return getWritingStatistics(
      state.doc.toString(),
      selection.empty ? '' : state.sliceDoc(selection.from, selection.to),
    );
  });

  const outlineHeadings = $derived.by(() => {
    if (!activeDocument) return [];
    return getMarkdownHeadings(manager.getEditorState(activeDocument.id));
  });
  const activeHeadingFrom = $derived.by(() => {
    if (!activeDocument) return null;
    const state = manager.getEditorState(activeDocument.id);
    return getActiveHeadingPosition(outlineHeadings, state.selection.main.head);
  });

  const previewSource = $derived(
    activeDocument
      ? editorContent(manager.getEditorState(activeDocument.id))
      : '',
  );

  const layout = $derived(prefs.layout);
  const splitRatio = $derived(prefs.splitRatio);
  const zenMode = $derived(prefs.zenMode);
  const writingMode = $derived(activeWritingMode(prefs));

  const registry = new CommandRegistry();
  const bindings: KeyBinding[] = [
    { command: 'palette.show', key: 'Mod+Shift+P', context: 'window' },
    { command: 'palette.close', key: 'Escape', context: 'palette' },
    { command: 'help.show', key: 'F1', context: 'window' },
    { command: 'preferences.toggle', key: 'Mod+,', context: 'window' },
    { command: 'quickOpen.show', key: 'Mod+P', context: 'window' },
    { command: 'quickOpen.close', key: 'Escape', context: 'quickOpen' },
    { command: 'search.find', key: 'Mod+F', context: 'editor' },
    {
      command: 'spellcheck.addToDictionary',
      key: 'Mod+Shift+A',
      context: 'editor',
    },
    { command: 'search.replace', key: 'Mod+H', context: 'editor' },
    { command: 'document.undo', key: 'Mod+Z', context: 'search' },
    { command: 'document.redo', key: 'Mod+Shift+Z', context: 'search' },
    { command: 'document.redo', key: 'Mod+Y', context: 'search' },
    { command: 'view.togglePreview', key: 'Mod+Shift+V', context: 'window' },
    { command: 'theme.toggle', key: 'Mod+Shift+L', context: 'window' },
    {
      command: 'syntax.toggleColors',
      key: 'Mod+Alt+Shift+C',
      context: 'window',
    },
    {
      command: 'split.moveDividerLeft',
      key: 'Mod+Alt+Left',
      context: 'window',
    },
    {
      command: 'split.moveDividerRight',
      key: 'Mod+Alt+Right',
      context: 'window',
    },
    { command: 'view.toggleZen', key: 'Mod+Alt+Z', context: 'window' },
    { command: 'focusMode.toggle', key: 'Mod+Alt+F', context: 'window' },
    { command: 'typewriter.toggle', key: 'Mod+Alt+T', context: 'window' },
    { command: 'font.increase', key: 'Mod+=', context: 'window' },
    { command: 'font.decrease', key: 'Mod+-', context: 'window' },
    { command: 'file.new', key: 'Mod+N', context: 'window' },
    { command: 'file.open', key: 'Mod+O', context: 'window' },
    { command: 'folder.open', key: 'Mod+Shift+O', context: 'window' },
    { command: 'sidebar.toggle', key: 'Mod+Shift+B', context: 'window' },
    { command: 'file.save', key: 'Mod+S', context: 'window' },
    { command: 'file.saveAs', key: 'Mod+Shift+S', context: 'window' },
    { command: 'file.saveAll', key: 'Mod+Alt+S', context: 'window' },
    { command: 'tab.close', key: 'Mod+W', context: 'window' },
    { command: 'tabs.next', key: 'Ctrl+Tab', context: 'window' },
    { command: 'tabs.next', key: 'Ctrl+PageDown', context: 'window' },
    { command: 'tabs.previous', key: 'Ctrl+Shift+Tab', context: 'window' },
    { command: 'tabs.previous', key: 'Ctrl+PageUp', context: 'window' },
  ];

  bindings.push(
    ...MARKDOWN_COMMANDS.map((command) => ({
      command: command.id,
      key: command.defaultKey,
      context: 'editor' as const,
    })),
  );

  function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  function getCommandContext(): CommandContext {
    if (quickOpenOpen) return 'quickOpen';
    if (paletteOpen) return 'palette';
    if (helpOpen || closeRequest) return 'dialog';

    const activeElement = document.activeElement;
    if (
      activeElement instanceof Element &&
      activeElement.closest('.cm-search')
    ) {
      // Search inputs retain their native text-editing undo behavior. Search
      // panel buttons use the document history commands instead.
      if (
        activeElement instanceof HTMLInputElement ||
        activeElement instanceof HTMLTextAreaElement
      ) {
        return 'window';
      }
      return 'search';
    }
    if (
      activeElement instanceof Element &&
      activeElement.closest('.cm-editor')
    ) {
      return 'editor';
    }

    return 'window';
  }

  function resolvedTheme(): 'light' | 'dark' {
    const applied = document.documentElement.dataset.theme;
    if (applied === 'light' || applied === 'dark') return applied;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function setSpellcheckEnabled(enabled: boolean): void {
    void preferencesService.update({ spellcheckEnabled: enabled });
  }

  function setSpellcheckLanguage(language: 'en' | 'es'): void {
    void preferencesService.update({ spellcheckLanguage: language });
  }

  function beginTypographyEdit(): void {
    draftEditorFont = prefs.editorFont;
    draftReadingFont = prefs.readingFont;
    draftFontSize = prefs.fontSize;
  }

  function acceptTypographyEdit(): void {
    void preferencesService.update({
      editorFont: draftEditorFont,
      readingFont: draftReadingFont,
      fontSize: draftFontSize,
    });
    preferencesOpen = false;
  }

  function cancelTypographyEdit(): void {
    beginTypographyEdit();
    preferencesOpen = false;
  }

  function applyTypography(): void {
    const editor =
      EDITOR_FONT_OPTIONS.find((option) => option.value === prefs.editorFont) ??
      EDITOR_FONT_OPTIONS[0];
    const reading =
      READING_FONT_OPTIONS.find(
        (option) => option.value === prefs.readingFont,
      ) ?? READING_FONT_OPTIONS[0];
    document.documentElement.style.setProperty('--font-editor', editor.family);
    document.documentElement.style.setProperty(
      '--font-editor-variation-settings',
      'variationSettings' in editor ? editor.variationSettings : 'normal',
    );
    document.documentElement.style.setProperty(
      '--font-reading',
      reading.family,
    );
  }

  function setTheme(theme: ThemePreference): void {
    void preferencesService.update({ theme });
  }

  function toggleTheme(): void {
    setTheme(resolvedTheme() === 'dark' ? 'light' : 'dark');
  }

  function toggleSyntaxColors(): void {
    void preferencesService.update({ syntaxColors: !prefs.syntaxColors });
  }

  function setWritingMode(mode: WritingMode): void {
    void preferencesService.update(writingModePatch(mode));
  }

  function toggleWritingMode(mode: Exclude<WritingMode, 'normal'>): void {
    setWritingMode(writingMode === mode ? 'normal' : mode);
  }

  function writingModeLabel(mode: WritingMode): string {
    if (mode === 'zen') return 'ZEN';
    if (mode === 'focus') return 'FOCUS';
    if (mode === 'typewriter') return 'TYPEWRITER';
    return 'Normal';
  }

  function writingModeHint(mode: WritingMode): string {
    if (mode === 'zen') return 'Esc';
    if (mode === 'focus') return formatKeybinding('Mod+Alt+F', 'linux');
    if (mode === 'typewriter') {
      return formatKeybinding('Mod+Alt+T', 'linux');
    }
    return formatKeybinding('Mod+Alt+Z', 'linux');
  }

  async function openDocumentPath(path: string): Promise<void> {
    await fileService.openPath(path);
    await recents.addFile(path);
  }

  async function openRecentEntry(entry: RecentEntry): Promise<void> {
    if (entry.kind === 'file') {
      await openDocumentPath(entry.path);
      return;
    }

    await fileTree.openPath(entry.path);
    activeFolder = entry.path;
    sidebarOpen = true;
    sidebarView = 'files';
    await recents.addFolder(entry.path);
  }

  async function openQuickOpen(): Promise<void> {
    paletteOpen = false;
    helpOpen = false;
    quickOpenOpen = true;
    quickOpenLoading = true;

    try {
      quickOpenItems = await quickOpenService.collect();
    } catch (error) {
      fileError = errorMessage(error);
      quickOpenOpen = false;
    } finally {
      quickOpenLoading = false;
    }
  }

  async function selectQuickOpenItem(item: QuickOpenItem): Promise<void> {
    quickOpenOpen = false;

    if (item.kind === 'tab' && item.documentId) {
      manager.activate(item.documentId);
      return;
    }
    if (!item.path) return;

    if (item.kind === 'recent-folder') {
      await fileTree.openPath(item.path);
      activeFolder = item.path;
      sidebarOpen = true;
      sidebarView = 'files';
      await recents.addFolder(item.path);
      return;
    }

    await openDocumentPath(item.path);
  }

  async function reportErrors(action: () => Promise<unknown>): Promise<void> {
    try {
      await action();
      fileError = '';
    } catch (error) {
      fileError = errorMessage(error);
    }
  }

  async function openDocumentSearch(mode: 'find' | 'replace'): Promise<void> {
    const hadOverlay = paletteOpen || quickOpenOpen || helpOpen;
    paletteOpen = false;
    quickOpenOpen = false;
    helpOpen = false;

    if (hadOverlay) await tick();

    if (mode === 'replace') editorCommands.openReplace();
    else editorCommands.openFind();
  }

  function commandDocumentId(args: unknown): DocumentId | null {
    if (typeof args === 'object' && args !== null && 'id' in args) {
      const id = (args as { id: unknown }).id;
      return typeof id === 'string' ? id : null;
    }
    return snapshot.activeId;
  }

  function setSplitRatio(ratio: number): void {
    const clamped = Math.min(0.8, Math.max(0.2, ratio));
    prefs = { ...prefs, splitRatio: clamped };
    void preferencesService.update({ splitRatio: clamped });
  }

  function closeDocument(id: DocumentId): void {
    const document = manager.getDocument(id);
    if (!document) return;

    if (manager.isDirty(id)) {
      fileError = '';
      closeRequest = { id, name: document.name };
      return;
    }

    manager.close(id);
  }

  function discardAndClose(): void {
    if (!closeRequest) return;
    manager.forceClose(closeRequest.id);
    closeRequest = null;
  }

  async function saveAndClose(): Promise<void> {
    if (!closeRequest) return;
    const request = closeRequest;

    try {
      const result = await fileService.save(request.id);
      if (result === 'saved') {
        manager.forceClose(request.id);
        closeRequest = null;
        fileError = '';
      } else {
        closeRequest = null;
      }
    } catch (error) {
      fileError = errorMessage(error);
    }
  }

  registry.register({
    id: 'palette.show',
    title: 'Show Command Palette',
    category: 'Application',
    handler: () => {
      paletteOpen = true;
      quickOpenOpen = false;
      helpOpen = false;
    },
  });
  registry.register({
    id: 'palette.close',
    title: 'Close Command Palette',
    category: 'Application',
    contexts: ['palette'],
    showInPalette: false,
    handler: () => {
      paletteOpen = false;
    },
  });
  registry.register({
    id: 'quickOpen.show',
    title: 'Quick Open',
    category: 'File',
    handler: () => openQuickOpen(),
  });
  registry.register({
    id: 'quickOpen.close',
    title: 'Close Quick Open',
    category: 'File',
    contexts: ['quickOpen'],
    showInPalette: false,
    handler: () => {
      quickOpenOpen = false;
    },
  });
  registry.register({
    id: 'help.show',
    title: 'Keyboard and Markdown Help',
    category: 'Help',
    handler: () => {
      paletteOpen = false;
      quickOpenOpen = false;
      helpOpen = true;
    },
  });

  registry.register({
    id: 'preferences.toggle',
    title: 'Toggle Preferences',
    category: 'View',
    handler: () => {
      if (!preferencesOpen) beginTypographyEdit();
      preferencesOpen = !preferencesOpen;
    },
  });
  registry.register({
    id: 'spellcheck.addToDictionary',
    title: 'Add to Personal Dictionary',
    category: 'Edit',
    contexts: ['editor'],
    handler: async () => {
      await editorCommands.addMisspelledWord((word) =>
        personalDictionary.add(word),
      );
    },
  });
  registry.register({
    id: 'search.find',
    title: 'Find in Document',
    category: 'Edit',
    contexts: ['editor'],
    handler: () => openDocumentSearch('find'),
  });
  registry.register({
    id: 'search.replace',
    title: 'Find and Replace',
    category: 'Edit',
    contexts: ['editor'],
    handler: () => openDocumentSearch('replace'),
  });
  registry.register({
    id: 'document.undo',
    title: 'Undo Document Change',
    category: 'Edit',
    contexts: ['search'],
    showInPalette: false,
    handler: () => {
      editorCommands.undo();
    },
  });
  registry.register({
    id: 'document.redo',
    title: 'Redo Document Change',
    category: 'Edit',
    contexts: ['search'],
    showInPalette: false,
    handler: () => {
      editorCommands.redo();
    },
  });
  registry.register({
    id: 'file.new',
    title: 'New Document',
    category: 'File',
    handler: () => {
      fileService.newDocument();
    },
  });
  registry.register({
    id: 'file.open',
    title: 'Open File…',
    category: 'File',
    handler: () =>
      reportErrors(async () => {
        const document = await fileService.openFile();
        if (document?.path) await recents.addFile(document.path);
      }),
  });
  registry.register({
    id: 'folder.open',
    title: 'Open Folder…',
    category: 'File',
    handler: () =>
      reportErrors(async () => {
        const path = await fileTree.openFolder();
        if (path) {
          activeFolder = path;
          sidebarOpen = true;
          sidebarView = 'files';
          await recents.addFolder(path);
        }
      }),
  });
  registry.register({
    id: 'sidebar.toggle',
    title: 'Toggle Sidebar',
    category: 'View',
    handler: () => {
      sidebarOpen = !sidebarOpen;
    },
  });
  registry.register({
    id: 'outline.show',
    title: 'Show Document Outline',
    category: 'View',
    handler: () => {
      sidebarOpen = true;
      sidebarView = 'outline';
    },
  });
  registry.register({
    id: 'file.save',
    title: 'Save',
    category: 'File',
    handler: (args) =>
      reportErrors(async () => {
        const id = commandDocumentId(args);
        if (id) await fileService.save(id);
      }),
  });
  registry.register({
    id: 'file.saveAs',
    title: 'Save As…',
    category: 'File',
    handler: (args) =>
      reportErrors(async () => {
        const id = commandDocumentId(args);
        if (id) await fileService.saveAs(id);
      }),
  });
  registry.register({
    id: 'file.saveAll',
    title: 'Save All',
    category: 'File',
    handler: () => reportErrors(() => fileService.saveAll()),
  });
  registry.register({
    id: 'export.html',
    title: 'Export HTML…',
    category: 'Export',
    handler: (args) => {
      const id = commandDocumentId(args);
      if (!id) return;
      const theme =
        document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      void reportErrors(() =>
        htmlExport.exportDocument(manager, id, theme, prefs.syntaxColors),
      );
    },
  });
  registry.register({
    id: 'file.print',
    title: 'Print / Save as PDF',
    category: 'Export',
    handler: () => {
      if (!activeDocument) return;
      if (prefs.layout !== 'split') {
        void preferencesService.update({ layout: 'split' });
      }
      window.setTimeout(() => window.print(), 250);
    },
  });
  registry.register({
    id: 'tab.close',
    title: 'Close Document',
    category: 'Tabs',
    handler: (args) => {
      const id = commandDocumentId(args);
      if (id) closeDocument(id);
    },
  });
  registry.register({
    id: 'tabs.next',
    title: 'Next Document',
    category: 'Tabs',
    handler: () => manager.activateNext(),
  });
  registry.register({
    id: 'tabs.previous',
    title: 'Previous Document',
    category: 'Tabs',
    handler: () => manager.activatePrevious(),
  });

  registry.register({
    id: 'view.togglePreview',
    title: 'Toggle Preview',
    category: 'View',
    handler: () => {
      void preferencesService.update({
        layout: prefs.layout === 'split' ? 'editor' : 'split',
      });
    },
  });
  registry.register({
    id: 'split.moveDividerLeft',
    title: 'Give Editor More Space',
    category: 'View',
    handler: () => setSplitRatio(splitRatio - 0.025),
  });
  registry.register({
    id: 'split.moveDividerRight',
    title: 'Give Preview More Space',
    category: 'View',
    handler: () => setSplitRatio(splitRatio + 0.025),
  });

  registry.register({
    id: 'view.toggleZen',
    title: 'Toggle Zen Mode',
    category: 'View',
    handler: () => toggleWritingMode('zen'),
  });
  registry.register({
    id: 'zen.exit',
    title: 'Exit Zen Mode',
    category: 'View',
    showInPalette: false,
    handler: () => {
      if (prefs.zenMode) setWritingMode('normal');
    },
  });
  registry.register({
    id: 'focusMode.toggle',
    title: 'Toggle Focus Mode',
    category: 'View',
    handler: () => toggleWritingMode('focus'),
  });
  registry.register({
    id: 'typewriter.toggle',
    title: 'Toggle Typewriter Mode',
    category: 'View',
    handler: () => toggleWritingMode('typewriter'),
  });
  registry.register({
    id: 'theme.toggle',
    title: 'Toggle Light/Dark Theme',
    category: 'View',
    handler: toggleTheme,
  });
  registry.register({
    id: 'syntax.toggleColors',
    title: 'Toggle Syntax Colors',
    category: 'View',
    handler: toggleSyntaxColors,
  });
  registry.register({
    id: 'font.increase',
    title: 'Increase Font Size',
    category: 'View',
    handler: () => {
      void preferencesService.update({
        fontSize: Math.min(32, prefs.fontSize + 1),
      });
    },
  });
  registry.register({
    id: 'font.decrease',
    title: 'Decrease Font Size',
    category: 'View',
    handler: () => {
      void preferencesService.update({
        fontSize: Math.max(10, prefs.fontSize - 1),
      });
    },
  });

  for (const command of MARKDOWN_COMMANDS) {
    registry.register({
      id: command.id,
      title: command.title,
      category: 'Markdown',
      contexts: ['editor'],
      handler: () => {
        editorCommands.run(command.id);
      },
    });
  }

  const effectiveBindings = $derived.by(() => {
    const overridden = applyKeymapOverrides(
      bindings,
      prefs.keymapOverrides,
      (command) => registry.has(command),
    );
    if (
      prefs.zenMode &&
      !paletteOpen &&
      !quickOpenOpen &&
      !helpOpen &&
      !closeRequest
    ) {
      return [
        ...overridden,
        { command: 'zen.exit', key: 'Escape', context: 'window' as const },
      ];
    }
    return overridden;
  });

  $effect(() => {
    const personalDictionarySnapshot = personalWords;
    manager.setSpellcheck(
      prefs.spellcheckEnabled,
      prefs.spellcheckLanguage,
      async (words, language) => {
        const baseResults = await platform.checkSpellWords(words, language);
        const personal = new Set(
          personalDictionarySnapshot.map((word) =>
            word.normalize('NFC').toLocaleLowerCase('und'),
          ),
        );
        return baseResults.map(
          (valid, index) =>
            valid ||
            personal.has(
              words[index].normalize('NFC').toLocaleLowerCase('und'),
            ),
        );
      },
    );
  });

  $effect(() => {
    manager.setWritingModes({
      focus: prefs.focusMode,
      typewriter: prefs.typewriterMode,
    });
  });

  $effect(() => {
    applyTheme();
    applyTypography();
    document.documentElement.style.setProperty(
      '--editor-font-size',
      `${prefs.fontSize}px`,
    );
  });

  function applyTheme(): void {
    const systemDark = window.matchMedia?.(
      '(prefers-color-scheme: dark)',
    ).matches;
    const theme =
      prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.syntaxColors = String(prefs.syntaxColors);
    document.documentElement.style.colorScheme = theme;
  }

  onMount(() => {
    editorCommands.setContextMenuHandler((word, x, y) => {
      spellingContext = {
        word,
        x: Math.min(x, window.innerWidth - 230),
        y: Math.min(y, window.innerHeight - 70),
      };
    });
    const closeSpellingContext = () => (spellingContext = null);
    const handlePreferencesEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !preferencesOpen) return;
      event.preventDefault();
      cancelTypographyEdit();
      document.querySelector<HTMLButtonElement>('.topbar-settings-trigger')?.focus();
    };
    window.addEventListener('pointerdown', closeSpellingContext);
    window.addEventListener('keydown', closeSpellingContext);
    window.addEventListener('keydown', handlePreferencesEscape);
    let restoring = true;
    let cancelled = false;
    let detachClose: (() => void) | undefined;

    const reportRecoveryError = (error: unknown) => {
      fileError = errorMessage(error);
    };
    const flushRecovery = () => {
      void recovery.flush().catch(reportRecoveryError);
    };
    const flushPreferences = () => {
      void preferencesService.flush().catch(reportRecoveryError);
    };

    const unsubscribe = manager.subscribe((value) => {
      snapshot = value;
      if (!restoring) recovery.schedule(manager);
    });
    const unsubscribePrefs = preferencesService.subscribe((value) => {
      prefs = value;
    });
    const unsubscribePersonalDictionary = personalDictionary.subscribe(
      (value) => {
        personalWords = value;
      },
    );
    void personalDictionary.ready;
    const detachKeymap = attachKeymap(window, {
      registry,
      bindings: () => effectiveBindings,
      getContext: getCommandContext,
      onError: (error, commandId) => {
        console.error(`Command failed: ${commandId}`, error);
      },
    });
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const handleMediaChange = () => {
      if (prefs.theme === 'system') applyTheme();
    };
    media?.addEventListener?.('change', handleMediaChange);

    window.addEventListener('beforeunload', flushRecovery);
    window.addEventListener('beforeunload', flushPreferences);
    void platform.window
      .onCloseRequested(() => recovery.flush())
      .then((unlisten) => {
        if (cancelled) unlisten();
        else detachClose = unlisten;
      })
      .catch(reportRecoveryError);

    void externalChanges.start().catch(reportRecoveryError);

    void (async () => {
      try {
        await recovery.restore(manager);
        if (manager.getSnapshot().documents.length === 0) {
          manager.createUntitled();
        }
      } catch (error) {
        reportRecoveryError(error);
      } finally {
        restoring = false;
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
      editorCommands.setContextMenuHandler(null);
      window.removeEventListener('pointerdown', closeSpellingContext);
      window.removeEventListener('keydown', closeSpellingContext);
      window.removeEventListener('keydown', handlePreferencesEscape);
      unsubscribePrefs();
      unsubscribePersonalDictionary();
      detachKeymap();
      detachClose?.();
      media?.removeEventListener?.('change', handleMediaChange);
      window.removeEventListener('beforeunload', flushRecovery);
      window.removeEventListener('beforeunload', flushPreferences);
      flushRecovery();
      flushPreferences();
      void externalChanges.stop();
    };
  });
</script>

<div class="app-frame">
  {#if !zenMode}
    <header class="topbar">
      <span class="brand">MDWriter</span>
      <div class="file-actions" aria-label="File actions">
        <button
          type="button"
          class="icon-button"
          aria-label="Open file"
          title={`Open file (${formatKeybinding('Mod+O', 'linux')})`}
          onclick={() => registry.execute('file.open')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3.5 7.5h6l2 2h9v9.5h-17z" /><path
              d="M3.5 7.5V5.5h7l2 2"
            />
          </svg>
        </button>
        <button
          type="button"
          class="icon-button"
          aria-label="Save file"
          title={`Save file (${formatKeybinding('Mod+S', 'linux')})`}
          disabled={!activeDocument}
          onclick={() => registry.execute('file.save')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 3.5h12l3.5 3.5v13.5h-17v-17z" /><path
              d="M8 3.5v6h8v-6M8 20.5v-7h8v7"
            />
          </svg>
        </button>
      </div>
      <span class="document-title">
        {activeDocument?.name ?? 'No document'}{activeDocument?.dirty
          ? ' •'
          : ''}
      </span>
      <div class="topbar-tools">
        <button
          type="button"
          class="command-button"
          aria-label="Open command palette"
          title={`Command palette (${formatKeybinding('Mod+Shift+P', 'linux')})`}
          onclick={() => registry.execute('palette.show')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
          </svg>
          <kbd>{formatKeybinding('Mod+Shift+P', 'linux')}</kbd>
        </button>
        <button
          type="button"
          class="topbar-settings-trigger"
          aria-label="Preferences"
          title="Preferences"
          aria-haspopup="dialog"
          aria-expanded={preferencesOpen}
          onclick={() => {
            beginTypographyEdit();
            preferencesOpen = true;
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
            <path d="m19.4 13.5 1.1.9-1.5 2.6-1.4-.5a7.8 7.8 0 0 1-1.6.9l-.3 1.5h-3l-.3-1.5a7.8 7.8 0 0 1-1.6-.9l-1.4.5-1.5-2.6 1.1-.9a7 7 0 0 1 0-1.8l-1.1-.9 1.5-2.6 1.4.5a7.8 7.8 0 0 1 1.6-.9l.3-1.5h3l.3 1.5a7.8 7.8 0 0 1 1.6.9l1.4-.5 1.5 2.6-1.1.9a7 7 0 0 1 0 1.8Z" />
          </svg>
        </button>
      </div>

    {#if preferencesOpen}
      <div class="preferences-overlay" role="presentation" onclick={(event) => {
        if (event.target === event.currentTarget) cancelTypographyEdit();
      }}>
        <section
          class="preferences-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preferences-title"
        >
          <header class="preferences-dialog-header">
            <div>
              <p class="preferences-eyebrow">HANJI</p>
              <h2 id="preferences-title">Preferences</h2>
            </div>
            <button type="button" class="preferences-close" aria-label="Close preferences" onclick={cancelTypographyEdit}>×</button>
          </header>
          <div class="preferences-dialog-content">
            <section class="settings-section">
              <h2>Appearance</h2>
              <label class="settings-field">
                <span>Theme</span>
                <ThemeSelector value={prefs.theme} onchange={setTheme} />
              </label>
            </section>
            <section class="settings-section">
              <h2>Typography</h2>
              <FontSelector
                label="Editor"
                kind="editor"
                value={draftEditorFont}
                options={EDITOR_FONT_OPTIONS}
                sample={"# Una página en blanco\nEscribir también es **pensar**.\n- Ideas claras\n- Palabras precisas\nuna frase"}
                onchange={(value) => (draftEditorFont = value as EditorFontPreference)}
              />
              <FontSelector
                label="Preview"
                kind="preview"
                value={draftReadingFont}
                options={READING_FONT_OPTIONS}
                sample={"# Una página en blanco\nEscribir también es **pensar**.\n- Ideas claras\n- Palabras precisas\nuna frase"}
                onchange={(value) => (draftReadingFont = value as ReadingFontPreference)}
              />
              <label class="font-size-control">
                <span>Editor size</span>
                <span class="font-size-value">{draftFontSize}px</span>
                <input type="range" min="10" max="32" step="1" value={draftFontSize}
                  oninput={(event) => (draftFontSize = Number(event.currentTarget.value))} />
              </label>
            </section>
            <section class="settings-section">
              <h2>Editor</h2>
              <label class="settings-check">
                <input type="checkbox" checked={prefs.spellcheckEnabled}
                  onchange={(event) => setSpellcheckEnabled(event.currentTarget.checked)} />
                <span>Spellcheck<small>Experimental</small></span>
              </label>
              <label class="settings-field">
                <span>Language</span>
                <select value={prefs.spellcheckLanguage} disabled={!prefs.spellcheckEnabled}
                  onchange={(event) => setSpellcheckLanguage(event.currentTarget.value as 'en' | 'es')}>
                  <option value="es">Español</option>
                  <option value="en">English (UK)</option>
                </select>
              </label>
              <div class="personal-dictionary" aria-label="Personal dictionary">
                <button type="button" class="manage-dictionary" onclick={() => (personalDictionaryOpen = true)}>
                  Manage Personal Dictionary…
                  <small>{personalWords.length} words · shared</small>
                </button>
              </div>
            </section>
          </div>
          <footer class="preferences-dialog-footer">
            <button type="button" class="typography-cancel" onclick={cancelTypographyEdit}>Close</button>
            <button type="button" class="typography-accept" onclick={acceptTypographyEdit}>Apply typography</button>
          </footer>
        </section>
      </div>
    {/if}
    </header>
  {/if}

  {#if fileError}
    <div class="file-error" role="alert">
      <span>{fileError}</span>
      <button
        type="button"
        aria-label="Dismiss error"
        onclick={() => (fileError = '')}
      >
        ×
      </button>
    </div>
  {/if}

  <div class="workspace">
    {#if sidebarOpen && !zenMode}
      <aside class="sidebar">
        <div class="sidebar-tabs" role="tablist" aria-label="Sidebar views">
          <button
            type="button"
            role="tab"
            aria-selected={sidebarView === 'files'}
            class:active={sidebarView === 'files'}
            onclick={() => (sidebarView = 'files')}
          >
            Files
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarView === 'recents'}
            class:active={sidebarView === 'recents'}
            onclick={() => (sidebarView = 'recents')}
          >
            Recents
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarView === 'outline'}
            class:active={sidebarView === 'outline'}
            onclick={() => (sidebarView = 'outline')}
          >
            Outline
          </button>
        </div>
        <div class="sidebar-content">
          {#if sidebarView === 'files'}
            <FileTree
              service={fileTree}
              onopenfile={(path) => reportErrors(() => openDocumentPath(path))}
              onopenfolder={() => registry.execute('folder.open')}
              onerror={(message) => (fileError = message)}
              ondelete={(path) => manager.markMissingUnder(path)}
              onrenamed={(oldPath, newPath) =>
                manager.renamePath(oldPath, newPath)}
            />
          {:else if sidebarView === 'recents'}
            <RecentsPanel
              service={recents}
              onopen={(entry) => reportErrors(() => openRecentEntry(entry))}
              onerror={(message) => (fileError = message)}
            />
          {:else}
            <DocumentOutline
              headings={outlineHeadings}
              {activeHeadingFrom}
              onselect={(position) => editorCommands.goToPosition(position)}
            />
          {/if}
        </div>
      </aside>
    {/if}

    <div class="editor-column">
      {#if !zenMode}
        <TabBar
          documents={snapshot.documents}
          activeId={snapshot.activeId}
          onactivate={(id) => manager.activate(id)}
          onclose={closeDocument}
          onnew={() => registry.execute('file.new')}
        />
      {/if}

      <main class="editor-pane">
        {#if activeDocument}
          <SplitView
            ratio={splitRatio}
            showPreview={layout === 'split'}
            onRatioChange={setSplitRatio}
          >
            {#snippet editor()}
              <DocumentEditor
                {manager}
                documentId={activeDocument.id}
                oneditorview={(view) => editorCommands.setView(view)}
              />
            {/snippet}
            {#snippet preview()}
              <MarkdownPreview
                source={previewSource}
                documentPath={activeDocument.path}
                {platform}
                onExternalLink={(url) =>
                  reportErrors(() => platform.openExternal(url))}
              />
            {/snippet}
          </SplitView>
        {:else}
          <div class="empty-state">
            <p>No open documents</p>
            <button type="button" onclick={() => registry.execute('file.new')}>
              New document
            </button>
          </div>
        {/if}
      </main>
    </div>
  </div>

  {#if !zenMode}
    <footer class="statusbar" role="status">
      <span>{activeDocument?.dirty ? 'Unsaved changes' : 'Saved'}</span>
      <span
        class="mode-indicator"
        aria-label={`Writing mode: ${writingModeLabel(writingMode)}`}
      >
        <span>{writingModeLabel(writingMode)}</span>
        <kbd>{writingModeHint(writingMode)}</kbd>
      </span>
      <span class="statusbar-location">{activeFolder ?? 'Markdown'}</span>
      {#if writingStats}
        <div class="writing-stats" aria-label="Writing statistics">
          {#if prefs.showWordCount}
            <span title="Words in document">{writingStats.words} words</span>
          {/if}
          {#if prefs.showCharacterCount}
            <span title="Characters in document">
              {writingStats.characters} chars
            </span>
          {/if}
          {#if prefs.showReadingTime && writingStats.words > 0}
            <span title="Estimated reading time">
              ~{writingStats.readingMinutes} min read
            </span>
          {/if}
          {#if prefs.showSelectionCount && writingStats.selectionCharacters > 0}
            <span title="Selected text">
              {writingStats.selectionWords} words · {writingStats.selectionCharacters}
              chars selected
            </span>
          {/if}
        </div>
      {/if}
      <details class="statusbar-settings">
        <summary aria-label="Configure status bar" title="Configure status bar">
          ···
        </summary>
        <div
          class="statusbar-menu"
          role="group"
          aria-label="Visible statistics"
        >
          <label>
            <input
              type="checkbox"
              checked={prefs.showWordCount}
              onchange={(event) =>
                preferencesService.update({
                  showWordCount: event.currentTarget.checked,
                })}
            />
            Word count
          </label>
          <label>
            <input
              type="checkbox"
              checked={prefs.showCharacterCount}
              onchange={(event) =>
                preferencesService.update({
                  showCharacterCount: event.currentTarget.checked,
                })}
            />
            Character count
          </label>
          <label>
            <input
              type="checkbox"
              checked={prefs.showReadingTime}
              onchange={(event) =>
                preferencesService.update({
                  showReadingTime: event.currentTarget.checked,
                })}
            />
            Reading time
          </label>
          <label>
            <input
              type="checkbox"
              checked={prefs.showSelectionCount}
              onchange={(event) =>
                preferencesService.update({
                  showSelectionCount: event.currentTarget.checked,
                })}
            />
            Selection count
          </label>
        </div>
      </details>
    </footer>
  {:else}
    <div
      class="zen-mode-indicator"
      role="status"
      aria-label="Writing mode: ZEN"
    >
      <span>ZEN</span>
      <kbd>Esc</kbd>
    </div>
  {/if}
</div>

{#if spellingContext}
  <div
    class="spelling-context-menu"
    style={`left: ${spellingContext.x}px; top: ${spellingContext.y}px`}
    role="menu"
    onpointerdown={(event) => event.stopPropagation()}
  >
    <button
      type="button"
      role="menuitem"
      onclick={() => {
        const word = spellingContext?.word;
        spellingContext = null;
        if (word)
          void personalDictionary.add(word).then((added) => {
            if (added) editorCommands.refreshSpellcheckNow();
          });
      }}
    >
      Add “{spellingContext.word}” to Personal Dictionary
    </button>
  </div>
{/if}

{#if personalDictionaryOpen}
  <PersonalDictionaryDialog
    words={personalWords}
    onremove={(word) => personalDictionary.remove(word)}
    onclose={() => (personalDictionaryOpen = false)}
  />
{/if}

{#if paletteOpen}
  <CommandPalette {registry} bindings={effectiveBindings} />
{/if}

{#if quickOpenOpen}
  <QuickOpen
    items={quickOpenItems}
    loading={quickOpenLoading}
    onselect={(item) => reportErrors(() => selectQuickOpenItem(item))}
    onclose={() => (quickOpenOpen = false)}
  />
{/if}

{#if helpOpen}
  <HelpDialog
    {registry}
    bindings={effectiveBindings}
    onclose={() => (helpOpen = false)}
  />
{/if}

{#if closeRequest}
  <CloseDocumentDialog
    documentName={closeRequest.name}
    errorMessage={fileError}
    oncancel={() => (closeRequest = null)}
    ondiscard={discardAndClose}
    onsave={saveAndClose}
  />
{/if}

<style>
  .app-frame {
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: transparent;
  }

  .workspace {
    min-height: 0;
    flex: 1;
    display: flex;
    background: transparent;
  }

  .sidebar {
    width: 17rem;
    min-height: 0;
    flex: none;
    display: flex;
    flex-direction: column;
    background: var(--surface-chrome);
    border-right: 1px solid var(--border-subtle);
    box-shadow:
      var(--shadow-chrome),
      inset -1px 0 0 var(--glass-highlight);
    -webkit-backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
    backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
  }

  .sidebar-tabs {
    display: flex;
    border-bottom: 1px solid var(--border-subtle);
  }

  .sidebar-tabs button {
    flex: 1;
    padding: 0.45rem;
    color: var(--text-secondary);
    background: transparent;
    border: 0;
    border-bottom: 2px solid transparent;
    cursor: pointer;
    transition:
      color 120ms ease,
      border-color 120ms ease;
  }

  .sidebar-tabs button.active {
    color: var(--text-primary);
    border-bottom-color: var(--text-primary);
  }

  .sidebar-content {
    min-height: 0;
    flex: 1;
    display: flex;
  }

  .sidebar-content :global(.file-tree),
  .sidebar-content :global(.recents-panel),
  .sidebar-content :global(.document-outline) {
    min-width: 0;
    flex: 1;
  }

  .editor-column {
    min-width: 0;
    min-height: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    background: transparent;
  }

  .topbar {
    position: relative;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 0.65rem;
    min-height: 44px;
    padding: 0.55rem 0.85rem;
    background: var(--surface-chrome);
    border-bottom: 1px solid var(--border-subtle);
    box-shadow: var(--shadow-chrome);
    -webkit-backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
    backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
  }

  .brand {
    margin-right: 0.3rem;
    font-weight: 650;
    letter-spacing: -0.02em;
  }

  .file-actions,
  .topbar-tools {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    flex: none;
  }
  .icon-button,
  .command-button,
  .topbar-settings-trigger {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-control);
    cursor: pointer;
    transition: color 120ms ease, background 120ms ease, border-color 120ms ease;
  }
  .topbar-settings-trigger svg {
    width: 1.1rem;
    height: 1.1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.65;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .topbar-settings-trigger:hover,
  .topbar-settings-trigger[aria-expanded='true'] {
    color: var(--text-primary);
    background: var(--state-hover);
    border-color: var(--border-subtle);
  }
  .preferences-overlay {
    position: fixed;
    z-index: 200;
    inset: 0;
    display: grid;
    place-items: center;
    padding: clamp(0.65rem, 3vw, 2rem);
    background: rgb(18 16 13 / 42%);
    -webkit-backdrop-filter: blur(5px);
    backdrop-filter: blur(5px);
  }
  .preferences-dialog {
    display: flex;
    flex-direction: column;
    width: min(48rem, 100%);
    max-height: min( min(56rem, calc(100dvh - 2rem)), 92dvh);
    min-height: 0;
    overflow: hidden;
    color: var(--text-primary);
    background: var(--surface-chrome-fallback);
    border: 1px solid var(--border-strong);
    border-radius: calc(var(--radius-control) * 1.6);
    box-shadow: var(--shadow-palette);
  }
  .preferences-dialog-header,
  .preferences-dialog-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: none;
    gap: 1rem;
    padding: 1rem 1.25rem;
    background: var(--surface-chrome);
  }
  .preferences-dialog-header {
    border-bottom: 1px solid var(--border-subtle);
  }
  .preferences-eyebrow {
    margin: 0 0 0.15rem;
    color: var(--text-muted);
    font-size: 0.62rem;
    font-weight: 650;
    letter-spacing: 0.14em;
  }
  .preferences-dialog-header h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
    letter-spacing: -0.025em;
  }
  .preferences-close {
    width: 2rem;
    height: 2rem;
    color: var(--text-secondary);
    background: var(--state-hover);
    border: 1px solid var(--border-subtle);
    border-radius: 50%;
    font-size: 1.25rem;
    cursor: pointer;
  }
  .preferences-dialog-content {
    display: grid;
    gap: 1.15rem;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1.25rem;
  }
  .preferences-dialog-footer {
    justify-content: flex-end;
    border-top: 1px solid var(--border-subtle);
  }
  .preferences-dialog-footer button {
    padding: 0.45rem 0.85rem;
    border-radius: var(--radius-control);
    font: inherit;
    font-size: 0.8rem;
    cursor: pointer;
  }
  .preferences-dialog-footer .typography-cancel {
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid var(--border-subtle);
  }
  .preferences-dialog-footer .typography-accept {
    color: var(--surface-workspace);
    background: var(--hanji-terracotta-foreground);
    border: 1px solid transparent;
  }
  .preferences-dialog :focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }
  .settings-section {
    display: grid;
    gap: 0.65rem;
  }
  .spelling-context-menu {
    position: fixed;
    z-index: 100;
    min-width: 13rem;
    max-width: 14rem;
    padding: 0.25rem;
    color: var(--text-primary);
    background: var(--surface-floating);
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-control);
    box-shadow: var(--shadow-floating);
  }
  .spelling-context-menu button {
    width: 100%;
    padding: 0.5rem 0.6rem;
    color: inherit;
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: calc(var(--radius-control) - 2px);
    cursor: pointer;
    font-size: 0.8rem;
  }
  .spelling-context-menu button:hover {
    background: var(--state-hover);
  }
  .manage-dictionary {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    width: 100%;
    padding: 0.5rem 0.6rem;
    color: var(--text-primary);
    text-align: left;
    background: transparent;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    cursor: pointer;
  }
  .manage-dictionary small {
    color: var(--text-muted);
    font-size: 0.7rem;
  }
  .personal-dictionary {
    display: grid;
    gap: 0.45rem;
  }
  .personal-dictionary-add {
    display: flex;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    gap: 0.35rem;
  }
  .personal-dictionary-add input {
    display: block;
    width: 0;
    min-width: 0;
    max-width: 100%;
    flex: 1 1 0;
    box-sizing: border-box;
    padding: 0.35rem 0.45rem;
    color: var(--text-primary);
    background: var(--surface-workspace);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
  }
  .personal-dictionary-add button,
  .personal-dictionary-list button {
    color: var(--text-secondary);
    background: transparent;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    cursor: pointer;
  }
  .personal-dictionary-add button {
    flex: 0 0 auto;
    padding: 0.3rem 0.55rem;
  }
  .personal-dictionary-add button:disabled,
  .personal-dictionary-add input:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .personal-dictionary-list {
    display: grid;
    gap: 0.2rem;
    max-height: 8rem;
    overflow-y: auto;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .personal-dictionary-list li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    color: var(--text-secondary);
    font-size: 0.78rem;
  }
  .personal-dictionary-list button {
    width: 1.4rem;
    height: 1.4rem;
  }
  .personal-dictionary-empty {
    margin: 0;
    color: var(--text-muted);
    font-size: 0.72rem;
  }
  .settings-section + .settings-section {
    padding-top: 0.85rem;
    border-top: 1px solid var(--border-subtle);
  }
  .settings-section h2 {
    margin: 0;
    color: var(--text-muted);
    font-size: 0.68rem;
    font-weight: 650;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .settings-field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    color: var(--text-secondary);
    font-size: 0.82rem;
  }
  .settings-field select {
    max-width: 9rem;
    padding: 0.3rem 0.4rem;
    color: var(--text-primary);
    background: var(--surface-workspace);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
  }
  .settings-check {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    color: var(--text-primary);
    font-size: 0.84rem;
    cursor: pointer;
  }
  .settings-check input {
    accent-color: var(--text-primary);
  }
  .settings-check small {
    display: block;
    margin-top: 0.1rem;
    color: var(--text-muted);
    font-size: 0.68rem;
  }

  .document-title {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    color: var(--text-secondary);
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .command-button {
    width: auto;
    min-width: 2rem;
    gap: 0.45rem;
    padding: 0.35rem 0.5rem;
    font-size: 0.78rem;
    white-space: nowrap;
  }
  .command-button kbd {
    color: var(--text-muted);
    font-size: 0.68rem;
  }
  @media (max-width: 560px) {
    .topbar {
      gap: 0.35rem;
      padding-inline: 0.45rem;
    }
    .topbar-tools {
      margin-left: auto;
      gap: 0.2rem;
    }
    .command-button {
      width: 2rem;
      min-width: 2rem;
      padding: 0.35rem;
    }
    .command-button kbd {
      display: none;
    }
  }

  kbd {
    font-family: inherit;
    font-size: 0.75rem;
  }

  .file-error {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.45rem 0.8rem;
    color: var(--error);
    background: var(--surface-chrome);
    border-bottom: 1px solid var(--border-subtle);
    -webkit-backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
    backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
    font-size: 0.85rem;
  }

  .file-error button {
    color: inherit;
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  .editor-pane {
    min-height: 0;
    flex: 1;
    overflow: hidden;
  }

  .empty-state {
    height: 100%;
    display: grid;
    place-content: center;
    gap: 1rem;
    color: var(--muted);
  }

  .empty-state button {
    padding: 0.5rem 0.8rem;
    color: var(--text-primary);
    background: var(--surface-workspace);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    cursor: pointer;
  }

  .statusbar {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    min-height: 28px;
    padding: 0.3rem 0.7rem;
    color: var(--text-secondary);
    background: var(--surface-chrome);
    border-top: 1px solid var(--border-subtle);
    box-shadow: var(--shadow-chrome);
    -webkit-backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
    backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
    font-size: 0.72rem;
  }

  .statusbar-location {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .writing-stats {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.85rem;
    flex: none;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .statusbar-settings {
    position: relative;
    flex: none;
  }

  .statusbar-settings summary {
    width: 1.5rem;
    color: var(--text-muted);
    text-align: center;
    list-style: none;
    cursor: pointer;
    border-radius: var(--radius-control);
  }

  .statusbar-settings summary::-webkit-details-marker {
    display: none;
  }

  .statusbar-settings summary:hover,
  .statusbar-settings[open] summary {
    color: var(--text-primary);
    background: var(--state-hover);
  }

  .statusbar-menu {
    position: absolute;
    z-index: 30;
    right: 0;
    bottom: calc(100% + 0.5rem);
    display: grid;
    gap: 0.55rem;
    min-width: 11rem;
    padding: 0.75rem;
    color: var(--text-primary);
    background: var(--surface-chrome);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-control);
    box-shadow: var(--shadow-chrome);
    -webkit-backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
    backdrop-filter: blur(var(--blur-chrome)) saturate(125%);
  }

  .statusbar-menu label {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    cursor: pointer;
  }

  .statusbar-menu input {
    accent-color: var(--text-primary);
  }

  .mode-indicator {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--text-secondary);
  }

  .mode-indicator kbd,
  .zen-mode-indicator kbd {
    font-size: 0.68rem;
  }

  .zen-mode-indicator {
    position: fixed;
    z-index: 10;
    right: 0.8rem;
    bottom: 0.6rem;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--text-muted);
    font-size: 0.65rem;
    letter-spacing: 0.08em;
    opacity: 0.42;
    pointer-events: none;
    user-select: none;
  }
</style>
