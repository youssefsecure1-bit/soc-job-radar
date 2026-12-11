export type CrawlStatus = 'ok' | 'blocked' | 'rate_limited' | 'empty' | 'error';

export type CrawlMethod = 'api' | 'browser' | 'search';

export interface SourceCheckEntry {
  source: string;
  method: CrawlMethod;
  urlOrQuery: string;
  status: CrawlStatus;
  httpStatus: number | null;
  itemsScanned: number;
  eligibleFound: number;
  notes: string;
}

export interface CrawlRun {
  runId: string;
  timestamp: string;
  trigger: string;
  window: string;
  totalScanned: number;
  newJobsAdded: number;
  sourcesChecked: SourceCheckEntry[];
}

export interface CrawlLogDataset {
  lastUpdated: string;
  retentionDays: number;
  runs: CrawlRun[];
  skippedRunsCount: number;
}

export interface SourceHealthSummary {
  source: string;
  checksCount: number;
  methods: CrawlMethod[];
  latestStatus: CrawlStatus;
  latestHttpStatus: number | null;
  latestTimestamp: string;
  latestNotes: string;
  totalItemsScanned: number;
  totalEligibleFound: number;
  issueCount: number;
  emptyCount: number;
  okCount: number;
  diagnosticReason: string | null;
}
