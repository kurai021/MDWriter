import { describe, expect, it } from 'vitest';
import {
  assertAllowedExternalUrl,
  decodeTextFile,
  detectLineEnding,
  encodeTextFile,
} from './textFile';

describe('text file encoding', () => {
  it('decodes plain UTF-8 with LF line endings', () => {
    const file = decodeTextFile(
      '/tmp/plain.md',
      new TextEncoder().encode('a\nb'),
    );

    expect(file).toEqual({
      path: '/tmp/plain.md',
      content: 'a\nb',
      hasBom: false,
      lineEnding: 'LF',
    });
  });

  it('detects and strips a UTF-8 BOM', () => {
    const bytes = new Uint8Array([
      0xef,
      0xbb,
      0xbf,
      ...new TextEncoder().encode('# BOM'),
    ]);
    const file = decodeTextFile('/tmp/bom.md', bytes);

    expect(file.hasBom).toBe(true);
    expect(file.content).toBe('# BOM');
    expect(file.content.startsWith('\uFEFF')).toBe(false);
  });

  it('detects CRLF and LF line endings', () => {
    expect(detectLineEnding('a\r\nb\r\n')).toBe('CRLF');
    expect(detectLineEnding('a\nb\n')).toBe('LF');
  });

  it('round-trips BOM and CRLF output', () => {
    const bytes = encodeTextFile('a\nb', { hasBom: true, lineEnding: 'CRLF' });

    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const decoded = decodeTextFile('/tmp/crlf.md', bytes);
    expect(decoded.hasBom).toBe(true);
    expect(decoded.lineEnding).toBe('CRLF');
    expect(decoded.content).toBe('a\r\nb');
  });

  it('normalizes line endings only when requested', () => {
    const encoder = new TextEncoder();
    expect(encodeTextFile('a\r\nb')).toEqual(encoder.encode('a\r\nb'));
    expect(encodeTextFile('a\r\nb', { lineEnding: 'LF' })).toEqual(
      encoder.encode('a\nb'),
    );
  });
});

describe('external URL policy', () => {
  it('allows web and mail URLs', () => {
    expect(assertAllowedExternalUrl('https://example.com').protocol).toBe(
      'https:',
    );
    expect(assertAllowedExternalUrl('http://example.com').protocol).toBe(
      'http:',
    );
    expect(assertAllowedExternalUrl('mailto:user@example.com').protocol).toBe(
      'mailto:',
    );
  });

  it('blocks executable and local URL schemes', () => {
    expect(() => assertAllowedExternalUrl('javascript:alert(1)')).toThrow(
      'Blocked external URL scheme',
    );
    expect(() => assertAllowedExternalUrl('file:///etc/passwd')).toThrow(
      'Blocked external URL scheme',
    );
  });
});
