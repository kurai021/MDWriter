import type { LineEnding, SaveTextOptions, TextFileContent } from './Platform';

const UTF8_BOM = [0xef, 0xbb, 0xbf] as const;

export function detectLineEnding(content: string): LineEnding {
  let crlf = 0;
  let lf = 0;

  for (let index = 0; index < content.length; index += 1) {
    if (content[index] !== '\n') continue;
    if (index > 0 && content[index - 1] === '\r') {
      crlf += 1;
    } else {
      lf += 1;
    }
  }

  return crlf > lf ? 'CRLF' : 'LF';
}

export function decodeTextFile(
  path: string,
  bytes: Uint8Array,
): TextFileContent {
  const hasBom =
    bytes.length >= UTF8_BOM.length &&
    UTF8_BOM.every((byte, index) => bytes[index] === byte);
  const contentBytes = hasBom ? bytes.subarray(UTF8_BOM.length) : bytes;
  const decoded = new TextDecoder('utf-8', { fatal: true }).decode(
    contentBytes,
  );
  const content = decoded.startsWith('\uFEFF') ? decoded.slice(1) : decoded;

  return {
    path,
    content,
    hasBom,
    lineEnding: detectLineEnding(content),
  };
}

export function encodeTextFile(
  content: string,
  options: SaveTextOptions = {},
): Uint8Array {
  const normalized = options.lineEnding
    ? content.replace(
        /\r\n|\r|\n/g,
        options.lineEnding === 'CRLF' ? '\r\n' : '\n',
      )
    : content;
  const body = new TextEncoder().encode(normalized);
  if (!options.hasBom) return body;

  const withBom = new Uint8Array(UTF8_BOM.length + body.length);
  withBom.set(UTF8_BOM);
  withBom.set(body, UTF8_BOM.length);
  return withBom;
}

export function assertAllowedExternalUrl(rawUrl: string): URL {
  const url = new URL(rawUrl);
  if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) {
    throw new Error(`Blocked external URL scheme: ${url.protocol}`);
  }
  return url;
}
