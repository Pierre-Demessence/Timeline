import type { TimePoint } from '../domain/types';

export function parseOptionalNumber(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseOptionalTimePoint(value: string): TimePoint | undefined {
  const parsed = parseOptionalNumber(value);
  return parsed === undefined ? undefined : { value: parsed };
}

export function timePointToInput(tp: TimePoint | undefined): string {
  return tp === undefined ? '' : String(tp.value);
}
