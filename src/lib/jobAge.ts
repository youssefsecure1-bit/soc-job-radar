import type { JobRecord } from '../types/jobs';

export type AgeWindow = 'all' | '7d' | '15d' | '30d' | '45d';

export const AGE_WINDOW_OPTIONS: ReadonlyArray<{ id: AgeWindow; label: string }> = [
  { id: 'all', label: 'All' },
  { id: '7d', label: '7d' },
  { id: '15d', label: '15d' },
  { id: '30d', label: '30d' },
  { id: '45d', label: '45d' },
];

const WINDOW_DAYS: Record<Exclude<AgeWindow, 'all'>, number> = {
  '7d': 7,
  '15d': 15,
  '30d': 30,
  '45d': 45,
};

const MS_PER_DAY = 86_400_000;

type JobAgeSource = Pick<JobRecord, 'fetchedAt' | 'postedAt'>;

/**
 * Uses the discovery timestamp when available, falling back to the posted
 * date. Returns null when neither value can be parsed.
 */
export function getJobAgeDays(job: JobAgeSource, nowMs = Date.now()): number | null {
  for (const reference of [job.fetchedAt, job.postedAt]) {
    if (!reference) continue;
    const timestamp = Date.parse(reference);
    if (!Number.isNaN(timestamp)) {
      return Math.max(0, Math.floor((nowMs - timestamp) / MS_PER_DAY));
    }
  }
  return null;
}

export function matchesAgeWindow(
  job: JobAgeSource,
  window: AgeWindow,
  nowMs = Date.now(),
): boolean {
  if (window === 'all') return true;
  const ageDays = getJobAgeDays(job, nowMs);
  if (ageDays === null) return false;
  return ageDays <= WINDOW_DAYS[window];
}
