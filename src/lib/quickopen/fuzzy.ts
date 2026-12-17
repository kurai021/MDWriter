export interface FuzzyMatch {
  score: number;
}

const WORD_BOUNDARIES = new Set(['/', '\\', '-', '_', '.', ' ', ':']);

export function fuzzyScore(query: string, text: string): number | null {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return 0;

  const normalizedText = text.toLowerCase();
  let queryIndex = 0;
  let score = 0;
  let previousMatch = -2;

  for (let textIndex = 0; textIndex < normalizedText.length; textIndex += 1) {
    if (normalizedText[textIndex] !== normalizedQuery[queryIndex]) continue;

    const isBoundary =
      textIndex === 0 || WORD_BOUNDARIES.has(normalizedText[textIndex - 1]);
    if (isBoundary) score += 12;
    if (textIndex === previousMatch + 1) score += 8;
    if (normalizedText.startsWith(normalizedQuery, textIndex)) score += 20;
    score += Math.max(0, 5 - textIndex * 0.05);
    previousMatch = textIndex;
    queryIndex += 1;

    if (queryIndex === normalizedQuery.length) {
      return score - normalizedText.length * 0.01;
    }
  }

  return null;
}

export function fuzzyFilter<T>(
  items: readonly T[],
  query: string,
  textFor: (item: T) => string,
  limit = 50,
): T[] {
  if (!query.trim()) return items.slice(0, limit);

  return items
    .map((item, index) => ({
      item,
      index,
      score: fuzzyScore(query, textFor(item)),
    }))
    .filter(
      (entry): entry is { item: T; index: number; score: number } =>
        entry.score !== null,
    )
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .slice(0, limit)
    .map((entry) => entry.item);
}
