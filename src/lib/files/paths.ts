const WINDOWS_RESERVED_NAMES =
  /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

export function pathSeparator(path: string): '/' | '\\' {
  return path.includes('\\') && !path.includes('/') ? '\\' : '/';
}

export function joinPath(parent: string, name: string): string {
  const separator = pathSeparator(parent);
  return parent.endsWith('/') || parent.endsWith('\\')
    ? `${parent}${name}`
    : `${parent}${separator}${name}`;
}

export function parentPath(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, '');
  const index = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
  if (index <= 0) return trimmed.slice(0, index + 1) || trimmed;
  return trimmed.slice(0, index);
}

export function baseName(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, '');
  const index = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
  return index >= 0 ? trimmed.slice(index + 1) : trimmed;
}

export function isPathInside(parent: string, candidate: string): boolean {
  const normalize = (value: string) =>
    value.replace(/\\/g, '/').replace(/\/+$/, '');
  const normalizedParent = normalize(parent);
  const normalizedCandidate = normalize(candidate);
  return (
    normalizedCandidate === normalizedParent ||
    normalizedCandidate.startsWith(`${normalizedParent}/`)
  );
}

export function validateEntryName(name: string): string | null {
  if (!name || name.trim() !== name)
    return 'Name cannot be empty or padded with spaces.';
  if (name === '.' || name === '..') return 'Name cannot be "." or "..".';
  if (name.length > 255) return 'Name is too long.';
  if (/[/\\]/.test(name) || [...name].some((char) => char.charCodeAt(0) < 32)) {
    return 'Name contains invalid characters.';
  }
  if (WINDOWS_RESERVED_NAMES.test(name)) return 'Name is reserved by Windows.';
  if (/[. ]$/.test(name)) return 'Name cannot end with a dot or space.';
  return null;
}

export function isHiddenSystemEntry(name: string): boolean {
  return ['.git', '.svn', '.hg', 'node_modules', '.DS_Store'].includes(name);
}
