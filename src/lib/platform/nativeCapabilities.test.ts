import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface Capability {
  permissions?: string[];
}

describe('native capability set', () => {
  it('includes the filesystem commands required by the platform adapter', () => {
    const capability = JSON.parse(
      readFileSync(
        join(process.cwd(), 'src-tauri', 'capabilities', 'default.json'),
        'utf8',
      ),
    ) as Capability;

    expect(capability.permissions).toEqual(
      expect.arrayContaining([
        'fs:allow-exists',
        'fs:allow-mkdir',
        'fs:allow-read-dir',
        'fs:allow-read-file',
        'fs:allow-rename',
        'fs:allow-watch',
        'fs:allow-unwatch',
        'fs:allow-write-file',
      ]),
    );
  });
});
