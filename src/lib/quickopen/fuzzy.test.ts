import { describe, expect, it } from 'vitest';
import { fuzzyFilter, fuzzyScore } from './fuzzy';

describe('fuzzy matching', () => {
  it('matches subsequences and rejects missing characters', () => {
    expect(fuzzyScore('rm', 'README.md')).not.toBeNull();
    expect(fuzzyScore('xyz', 'README.md')).toBeNull();
  });

  it('ranks prefixes and boundaries above scattered matches', () => {
    const items = ['docs/readme-notes.md', 'README.md', 'my-reading-list.md'];
    const result = fuzzyFilter(items, 'read', (item) => item);

    expect(result[0]).toBe('README.md');
  });

  it('returns the original order for an empty query', () => {
    const items = ['b', 'a'];
    expect(fuzzyFilter(items, '', (item) => item)).toEqual(items);
  });
});
