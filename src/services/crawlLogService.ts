import { isCrawlIssueStatus } from '../lib/formatters';
import type {
  CrawlLogDataset,
  CrawlMethod,
  CrawlRun,
  CrawlStatus,
  SourceCheckEntry,
  SourceHealthSummary,
} from '../types/crawlLog';

const VALID_STATUSES = new Set<CrawlStatus>(['ok', 'blocked', 'rate_limited', 'empty', 'error']);
const VALID_METHODS = new Set<CrawlMethod>(['api', 'browser', 'search']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function normalizeStatus(value: unknown): CrawlStatus {
  if (typeof value === 'string' && VALID_STATUSES.has(value as CrawlStatus)) {
    return value as CrawlStatus;
  }
  return 'error';
}

function normalizeMethod(value: unknown): CrawlMethod {
  if (typeof value === 'string' && VALID_METHODS.has(value as CrawlMethod)) {
    return value as CrawlMethod;
  }
  return 'browser';
}

function parseSourceEntry(raw: unknown): SourceCheckEntry | null {
  if (!isRecord(raw)) return null;
  const source = asString(raw.source);
  const urlOrQuery = asString(raw.urlOrQuery);
  if (!source) return null;

  const httpStatus =
    typeof raw.httpStatus === 'number' && Number.isFinite(raw.httpStatus)
      ? raw.httpStatus
      : null;

  return {
    source,
    method: normalizeMethod(raw.method),
    urlOrQuery: urlOrQuery || '(query not recorded)',
    status: normalizeStatus(raw.status),
    httpStatus,
    itemsScanned: Math.max(0, asNumber(raw.itemsScanned, 0)),
    eligibleFound: Math.max(0, asNumber(raw.eligibleFound, 0)),
    notes: asString(raw.notes, 'No notes recorded.'),
  };
}

function parseRun(raw: unknown): CrawlRun | null {
  if (!isRecord(raw)) return null;
  const runId = asString(raw.runId);
  const timestamp = asString(raw.timestamp);
  if (!runId || !timestamp) return null;

  const rawEntries = Array.isArray(raw.sourcesChecked) ? raw.sourcesChecked : [];
  const sourcesChecked: SourceCheckEntry[] = [];
  for (const entry of rawEntries) {
    const parsed = parseSourceEntry(entry);
    if (parsed) sourcesChecked.push(parsed);
  }

  return {
    runId,
    timestamp,
    trigger: asString(raw.trigger, 'unknown'),
    window: asString(raw.window, 'unspecified'),
    totalScanned: Math.max(0, asNumber(raw.totalScanned, 0)),
    newJobsAdded: Math.max(0, asNumber(raw.newJobsAdded, 0)),
    sourcesChecked,
  };
}

export async function fetchCrawlLogDataset(signal?: AbortSignal): Promise<CrawlLogDataset> {
  const response = await fetch('./data/crawl-log.json', {
    signal,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Unable to load crawl log (HTTP ${response.status}).`);
  }

  const raw: unknown = await response.json();
  if (!isRecord(raw)) {
    throw new Error('Malformed crawl-log.json: expected a JSON object.');
  }

  const rawRuns = Array.isArray(raw.runs) ? raw.runs : [];
  const runs: CrawlRun[] = [];
  let skippedRunsCount = 0;

  for (const r of rawRuns) {
    const parsed = parseRun(r);
    if (parsed) {
      runs.push(parsed);
    } else {
      skippedRunsCount += 1;
    }
  }

  // Sort runs newest first chronologically
  runs.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return {
    lastUpdated: asString(raw.lastUpdated),
    retentionDays: Math.max(1, asNumber(raw.retentionDays, 5)),
    runs,
    skippedRunsCount,
  };
}

function deriveDiagnosticReason(entries: Array<{ entry: SourceCheckEntry; timestamp: string }>): string | null {
  const issues = entries.filter(({ entry }) => isCrawlIssueStatus(entry.status));
  const totalEligible = entries.reduce((sum, { entry }) => sum + entry.eligibleFound, 0);
  const latest = entries[0]?.entry;

  if (issues.length > 0) {
    const parts: string[] = [];
    const has403 = issues.some((i) => i.entry.httpStatus === 403 || i.entry.status === 'blocked');
    const has429 = issues.some((i) => i.entry.httpStatus === 429 || i.entry.status === 'rate_limited');
    const hasJsError = issues.some(
      (i) => i.entry.status === 'error' && /javascript|empty|render/i.test(i.entry.notes),
    );
    const hasOtherError = issues.some((i) => i.entry.status === 'error');

    if (has403) parts.push('HTTP 403 / Cloudflare block');
    if (has429) parts.push('HTTP 429 rate-limited');
    if (hasJsError) parts.push('JS-rendered empty response');
    else if (hasOtherError) parts.push('Connection / endpoint error');

    if (totalEligible === 0 && latest) {
      parts.push('0 eligible jobs');
    }
    return parts.join(' · ');
  }

  if (entries.every(({ entry }) => entry.status === 'empty')) {
    return 'Empty — 0 eligible matches in window';
  }

  if (totalEligible === 0) {
    return '0 eligible jobs yielded across scans';
  }

  return null;
}

/**
 * Aggregates all `sourcesChecked` records across the 5-day crawl history by `source`.
 */
export function buildSourceHealthMatrix(runs: CrawlRun[]): SourceHealthSummary[] {
  const bySource = new Map<string, Array<{ entry: SourceCheckEntry; timestamp: string }>>();

  // `runs` is already newest-first; iterating in order preserves newest checks at index 0
  for (const run of runs) {
    for (const entry of run.sourcesChecked) {
      const list = bySource.get(entry.source) ?? [];
      list.push({ entry, timestamp: run.timestamp });
      bySource.set(entry.source, list);
    }
  }

  const summaries: SourceHealthSummary[] = [];

  for (const [source, records] of bySource.entries()) {
    const methodsSet = new Set<CrawlMethod>();
    let totalItemsScanned = 0;
    let totalEligibleFound = 0;
    let issueCount = 0;
    let emptyCount = 0;
    let okCount = 0;

    for (const { entry } of records) {
      methodsSet.add(entry.method);
      totalItemsScanned += entry.itemsScanned;
      totalEligibleFound += entry.eligibleFound;
      if (isCrawlIssueStatus(entry.status)) issueCount += 1;
      else if (entry.status === 'empty') emptyCount += 1;
      else okCount += 1;
    }

    // Prioritize showing an issue status as representative if the source had an error/block/rate-limit
    // alongside ok fallback queries (e.g., Jooble API 403 + browser fallback OK), otherwise latest entry.
    const latestRecord = records[0];
    const primaryIssue = records.find((r) => isCrawlIssueStatus(r.entry.status));
    const representative =
      latestRecord.entry.status === 'ok' && primaryIssue && totalEligibleFound === 0
        ? primaryIssue
        : latestRecord;

    summaries.push({
      source,
      checksCount: records.length,
      methods: [...methodsSet],
      latestStatus: representative.entry.status,
      latestHttpStatus: representative.entry.httpStatus,
      latestTimestamp: representative.timestamp,
      latestNotes: representative.entry.notes,
      totalItemsScanned,
      totalEligibleFound,
      issueCount,
      emptyCount,
      okCount,
      diagnosticReason: deriveDiagnosticReason(records),
    });
  }

  // Sort: sources with issues or empty first (for immediate audit visibility), then by eligibleFound desc
  const severityRank = (s: SourceHealthSummary): number => {
    if (s.latestStatus === 'blocked' || s.latestStatus === 'error') return 0;
    if (s.latestStatus === 'rate_limited') return 1;
    if (s.latestStatus === 'empty') return 2;
    if (s.issueCount > 0) return 3;
    if (s.totalEligibleFound === 0) return 4;
    return 5;
  };

  summaries.sort((a, b) => {
    const rankDiff = severityRank(a) - severityRank(b);
    if (rankDiff !== 0) return rankDiff;
    return b.totalEligibleFound - a.totalEligibleFound || b.totalItemsScanned - a.totalItemsScanned;
  });

  return summaries;
}
