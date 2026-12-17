import { describe, expect, it } from 'vitest';
import {
  baseName,
  isHiddenSystemEntry,
  isPathInside,
  joinPath,
  parentPath,
  validateEntryName,
} from './paths';

describe('path helpers', () => {
  it('joins and splits POSIX and Windows paths', () => {
    expect(joinPath('/notes', 'a.md')).toBe('/notes/a.md');
    expect(joinPath('C:\\notes', 'a.md')).toBe('C:\\notes\\a.md');
    expect(parentPath('/notes/a.md')).toBe('/notes');
    expect(parentPath('C:\\notes\\a.md')).toBe('C:\\notes');
    expect(parentPath('/a.md')).toBe('/');
    expect(baseName('/notes/a.md')).toBe('a.md');
    expect(baseName('C:\\notes\\a.md')).toBe('a.md');
  });

  it('detects descendants without prefix false positives', () => {
    expect(isPathInside('/notes', '/notes/a.md')).toBe(true);
    expect(isPathInside('/notes', '/notes/sub/a.md')).toBe(true);
    expect(isPathInside('/notes', '/notes-old/a.md')).toBe(false);
    expect(isPathInside('C:\\notes', 'C:\\notes\\a.md')).toBe(true);
  });

  it('validates entry names conservatively across platforms', () => {
    expect(validateEntryName('note.md')).toBeNull();
    expect(validateEntryName('')).not.toBeNull();
    expect(validateEntryName(' padded')).not.toBeNull();
    expect(validateEntryName('a/b')).not.toBeNull();
    expect(validateEntryName('..')).not.toBeNull();
    expect(validateEntryName('CON')).not.toBeNull();
    expect(validateEntryName('name.')).not.toBeNull();
  });

  it('identifies system entries excluded from the tree', () => {
    expect(isHiddenSystemEntry('.git')).toBe(true);
    expect(isHiddenSystemEntry('node_modules')).toBe(true);
    expect(isHiddenSystemEntry('notes')).toBe(false);
  });
});
