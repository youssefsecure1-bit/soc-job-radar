import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  copyToClipboard,
  extractClickableUrls,
  formatCairoTimestamp,
  isCrawlIssueStatus,
} from '../../lib/formatters';
import type { CrawlRun, SourceCheckEntry } from '../../types/crawlLog';
import { CrawlStatusBadge, MethodBadge } from '../ui/Badges';

export type AuditStatusFilter = 'all' | 'issues' | 'ok' | 'empty';

interface SweepTimelineProps {
  runs: CrawlRun[];
  selectedSource: string;
  onSelectSource: (source: string) => void;
  onNotify: (msg: string) => void;
}

const STATUS_FILTER_OPTIONS: Array<{ id: AuditStatusFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'issues', label: 'Issues (Blocked / Rate Limited / Error)' },
  { id: 'ok', label: 'OK' },
  { id: 'empty', label: 'Empty' },
];

function entryMatchesFilters(
  entry: SourceCheckEntry,
  statusFilter: AuditStatusFilter,
  sourceFilter: string,
  query: string,
): boolean {
  if (sourceFilter !== 'all' && entry.source !== sourceFilter) return false;
  if (statusFilter === 'issues' && !isCrawlIssueStatus(entry.status)) return false;
  if (statusFilter === 'ok' && entry.status !== 'ok') return false;
  if (statusFilter === 'empty' && entry.status !== 'empty') return false;

  const q = query.trim().toLowerCase();
  if (q) {
    const text = `${entry.source} ${entry.method} ${entry.urlOrQuery} ${entry.notes}`.toLowerCase();
    if (!text.includes(q)) return false;
  }
  return true;
}

export function SweepTimeline({
  runs,
  selectedSource,
  onSelectSource,
  onNotify,
}: SweepTimelineProps) {
  const [statusFilter, setStatusFilter] = useState<AuditStatusFilter>('all');
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [collapsedRuns, setCollapsedRuns] = useState<Record<string, boolean>>({});

  const sourceList = useMemo(() => {
    const set = new Set<string>();
    for (const run of runs) {
      for (const s of run.sourcesChecked) {
        set.add(s.source);
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [runs]);

  const filteredRuns = useMemo(() => {
    return runs.map((run) => {
      const entries = run.sourcesChecked.filter((e) =>
        entryMatchesFilters(e, statusFilter, selectedSource, query),
      );
      return { run, entries };
    });
  }, [runs, statusFilter, selectedSource, query]);

  const totalMatchingEntries = useMemo(
    () => filteredRuns.reduce((acc, item) => acc + item.entries.length, 0),
    [filteredRuns],
  );

  const hasFilters = statusFilter !== 'all' || selectedSource !== 'all' || query.trim().length > 0;

  async function handleCopyUrl(value: string, key: string) {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedKey(key);
      onNotify('Copied query / URL to clipboard.');
      window.setTimeout(() => setCopiedKey(null), 1600);
    }
  }

  function toggleRun(runId: string) {
    setCollapsedRuns((prev) => ({ ...prev, [runId]: !prev[runId] }));
  }

  function resetAll() {
    setStatusFilter('all');
    onSelectSource('all');
    setQuery('');
  }

  return (
    <section aria-label="Sweep Runs Timeline">
      <div className="timeline-controls">
        <div className="timeline-controls-left">
          <div className="segmented-group" role="group" aria-label="Filter crawl entries by status">
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`segmented-btn ${statusFilter === opt.id ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="select-wrap">
            <label htmlFor="audit-source-select" className="select-label">
              Source
            </label>
            <select
              id="audit-source-select"
              className="select-control"
              value={selectedSource}
              onChange={(e) => onSelectSource(e.target.value)}
            >
              <option value="all">All Sources</option>
              {sourceList.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <div className="search-box" style={{ minWidth: 230 }}>
            <Search size={14} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              className="input-control search-input"
              placeholder="Filter URL, query, or notes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter crawl log entries"
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear timeline search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {totalMatchingEntries} matching check{totalMatchingEntries === 1 ? '' : 's'}
          </span>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
              <RotateCcw size={12} aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {totalMatchingEntries === 0 ? (
        <div className="state-panel">
          <h3 className="state-panel-title">No crawl entries match these filters</h3>
          <p className="state-panel-desc">
            Adjust the status filter, source selector, or search query to inspect logged crawl
            attempts.
          </p>
          <button type="button" className="btn btn-primary" onClick={resetAll}>
            Reset Crawl Filters
          </button>
        </div>
      ) : (
        filteredRuns.map(({ run, entries }, idx) => {
          if (hasFilters && entries.length === 0) return null;
          const isCollapsed = collapsedRuns[run.runId] ?? idx > 0;
          const issueCount = run.sourcesChecked.filter((e) => isCrawlIssueStatus(e.status)).length;

          return (
            <article key={run.runId} className="run-card">
              <button
                type="button"
                className="run-card-header"
                onClick={() => toggleRun(run.runId)}
                aria-expanded={!isCollapsed}
              >
                <div className="run-card-meta">
                  <span className="run-id mono">{run.runId}</span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {formatCairoTimestamp(run.timestamp)}
                  </span>
                  <span className="pill pill-subtle mono">{run.trigger}</span>
                  <span className="pill pill-subtle mono">{run.window}</span>
                  {issueCount > 0 && (
                    <span className="pill tone-err mono">{issueCount} issues</span>
                  )}
                </div>

                <div className="run-metrics">
                  <span>
                    Scanned: <strong className="mono">{run.totalScanned.toLocaleString()}</strong>
                  </span>
                  <span>
                    New jobs:{' '}
                    <strong className="mono" style={{ color: 'var(--status-applied-text)' }}>
                      {run.newJobsAdded}
                    </strong>
                  </span>
                  <span className="mono" style={{ color: 'var(--text-muted)' }}>
                    {entries.length}/{run.sourcesChecked.length} checks
                  </span>
                  {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                </div>
              </button>

              {!isCollapsed && (
                <div className="table-scroll" style={{ borderTop: '1px solid var(--border-hairline)' }}>
                  <table className="audit-table">
                    <thead>
                      <tr>
                        <th>Source</th>
                        <th>Method</th>
                        <th>Attempted URL / Query</th>
                        <th>Status</th>
                        <th>HTTP</th>
                        <th>Scanned</th>
                        <th>Eligible</th>
                        <th>Diagnostic Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry, entryIdx) => {
                        const urls = extractClickableUrls(entry.urlOrQuery);
                        const copyId = `${run.runId}-${entryIdx}`;
                        const httpDisplay =
                          entry.httpStatus !== null ? String(entry.httpStatus) : 'NULL';
                        const httpColor =
                          entry.httpStatus === 403 || entry.httpStatus === null
                            ? 'var(--status-err-text)'
                            : entry.httpStatus === 429
                              ? 'var(--status-warn-text)'
                              : 'var(--text-primary)';

                        return (
                          <tr key={copyId}>
                            <td style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                              {entry.source}
                            </td>
                            <td>
                              <MethodBadge method={entry.method} />
                            </td>
                            <td>
                              <div className="url-cell">
                                <span className="url-raw-text">{entry.urlOrQuery}</span>
                                <div className="url-links-row">
                                  {urls.slice(0, 3).map((u) => {
                                    let hostLabel = u;
                                    try {
                                      const parsed = new URL(u);
                                      hostLabel = `${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}`;
                                    } catch {
                                      // fallback to raw
                                    }
                                    return (
                                      <a
                                        key={u}
                                        href={u}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="url-link-pill mono"
                                        title={u}
                                      >
                                        <span style={{ maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                          {hostLabel}
                                        </span>
                                        <ExternalLink size={10} aria-hidden="true" />
                                      </a>
                                    );
                                  })}
                                  {urls.length > 3 && (
                                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                                      +{urls.length - 3} more
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    className="url-link-pill"
                                    onClick={() => handleCopyUrl(entry.urlOrQuery, copyId)}
                                    title="Copy full URL / query"
                                  >
                                    {copiedKey === copyId ? (
                                      <>
                                        <Check size={10} style={{ color: 'var(--status-applied-text)' }} />
                                        Copied
                                      </>
                                    ) : (
                                      <>
                                        <Copy size={10} />
                                        Copy
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </td>
                            <td>
                              <CrawlStatusBadge status={entry.status} />
                            </td>
                            <td className="mono" style={{ color: httpColor, fontWeight: 600 }}>
                              {httpDisplay}
                            </td>
                            <td className="mono">{entry.itemsScanned}</td>
                            <td
                              className="mono"
                              style={{
                                color:
                                  entry.eligibleFound > 0
                                    ? 'var(--status-applied-text)'
                                    : 'var(--text-muted)',
                                fontWeight: 700,
                              }}
                            >
                              {entry.eligibleFound}
                            </td>
                            <td className="notes-cell">{entry.notes}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })
      )}
    </section>
  );
}
