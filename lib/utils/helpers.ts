export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
export function safeFileName(value: string, fallback = "download"): string {
  const name = value.split(/[\\/]/).pop()?.replace(/[\r\n"<>:|?*]/g, "_").trim().slice(0, 180);
  return name || fallback;
}
