export function normalizeContactEmail(value: string) {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  if (
    normalized.length > 320
    || /\s/.test(normalized)
    || !/^[^@]+@[^@]+\.[^@]+$/.test(normalized)
  ) return undefined;
  return normalized;
}
