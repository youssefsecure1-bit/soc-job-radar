import { AlertCircle } from 'lucide-react';
import { useMemo } from 'react';
import { formatCairoTimestamp } from '../../lib/formatters';
import { buildSourceHealthMatrix } from '../../services/crawlLogService';
import type { CrawlRun } from '../../types/crawlLog';
import { CrawlStatusBadge, MethodBadge } from '../ui/Badges';

interface SourceHealthMatrixProps {
  runs: CrawlRun[];
  retentionDays: number;
  selectedSource: string;
  onSelectSource: (source: string) => void;
}

export function SourceHealthMatrix({
  runs,
  retentionDays,
  selectedSource,
  onSelectSource,
}: SourceHealthMatrixProps) {
  const summaries = useMemo(() => buildSourceHealthMatrix(runs), [runs]);

  const totals = useMemo(() => {
    let totalChecks = 0;
    let totalScanned = 0;
    let totalEligible = 0;
    for (const r of runs) {
      totalChecks += r.sourcesChecked.length;
      totalScanned += r.totalScanned;
      for (const s of r.sourcesChecked) {
        totalEligible += s.eligibleFound;
      }
    }
    const flaggedSources = summaries.filter((s) => s.diagnosticReason !== null);
    return { totalChecks, totalScanned, totalEligible, flaggedSources };
  }, [runs, summaries]);

  return (
    <div>
      <section className="audit-kpi-grid" aria-label="Crawl audit summary metrics">
        <div className="kpi-card">
          <span className="kpi-label">Sweep Runs ({retentionDays}d)</span>
          <span className="kpi-value mono">{runs.length}</span>
          <span className="kpi-sub">Rolling {retentionDays}-day window</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Source Checks</span>
          <span className="kpi-value mono">{totals.totalChecks}</span>
          <span className="kpi-sub">Across {summaries.length} sources</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Items Scanned</span>
          <span className="kpi-value mono">{totals.totalScanned.toLocaleString()}</span>
          <span className="kpi-sub">Listings &amp; API pages inspected</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Eligible Found</span>
          <span className="kpi-value kpi-value-positive mono">{totals.totalEligible}</span>
          <span className="kpi-sub">Verified SOC / Cybersecurity hits</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Sources Flagged</span>
          <span
            className={`kpi-value mono ${
              totals.flaggedSources.length > 0 ? 'kpi-value-error' : 'kpi-value-positive'
            }`}
          >
            {totals.flaggedSources.length}
          </span>
          <span className="kpi-sub">Blocks, 429s, JS errors, or 0 yield</span>
        </div>
      </section>

      {totals.flaggedSources.length > 0 && (
        <section className="diagnostic-callout" aria-label="Source diagnostics requiring attention">
          <div className="diagnostic-header">
            <AlertCircle size={15} aria-hidden="true" />
            <span>
              Source Diagnostics — Click any flagged source to inspect its exact requests below
            </span>
          </div>
          <div className="diagnostic-chips">
            {totals.flaggedSources.map((item) => {
              const isSelected = selectedSource === item.source;
              return (
                <button
                  key={item.source}
                  type="button"
                  className={`diagnostic-chip ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => onSelectSource(isSelected ? 'all' : item.source)}
                >
                  <strong>{item.source}</strong>
                  <CrawlStatusBadge status={item.latestStatus} />
                  {item.latestHttpStatus !== null && (
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      HTTP {item.latestHttpStatus}
                    </span>
                  )}
                  <span style={{ color: 'var(--text-secondary)', fontSize: 11.5 }}>
                    {item.diagnosticReason}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="panel-card" aria-label="Aggregated Source Health Matrix">
        <div className="panel-card-header">
          <div>
            <h3 className="panel-card-title">Source Health Matrix (Last {retentionDays} Days)</h3>
            <p className="panel-card-subtitle">
              Aggregated across all logged runs · Click any row to filter the run log by source
            </p>
          </div>
          {selectedSource !== 'all' && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onSelectSource('all')}
            >
              Showing: <strong>{selectedSource}</strong> · Clear
            </button>
          )}
        </div>

        <div className="table-scroll">
          <table className="audit-table">
            <thead>
              <tr>
                <th>Source</th>
                <th>Checks (5d)</th>
                <th>Methods</th>
                <th>Latest Status</th>
                <th>HTTP</th>
                <th>Items Scanned</th>
                <th>Eligible Found</th>
                <th>Diagnostic &amp; Latest Notes</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((row) => {
                const isSelected = selectedSource === row.source;
                const httpTone =
                  row.latestHttpStatus === 403 || row.latestHttpStatus === null
                    ? 'var(--status-err-text)'
                    : row.latestHttpStatus === 429
                      ? 'var(--status-warn-text)'
                      : 'var(--text-primary)';

                return (
                  <tr
                    key={row.source}
                    className={`audit-row-clickable ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onSelectSource(isSelected ? 'all' : row.source)}
                    title={`Click to filter timeline by ${row.source}`}
                  >
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {row.source}
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatCairoTimestamp(row.latestTimestamp, true)}
                      </div>
                    </td>
                    <td className="mono" style={{ color: 'var(--text-primary)' }}>
                      {row.checksCount}
                      {row.issueCount > 0 && (
                        <div style={{ fontSize: 11, color: 'var(--status-err-text)' }}>
                          {row.issueCount} issue{row.issueCount === 1 ? '' : 's'}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="chips-wrap">
                        {row.methods.map((m) => (
                          <MethodBadge key={m} method={m} />
                        ))}
                      </div>
                    </td>
                    <td>
                      <CrawlStatusBadge status={row.latestStatus} />
                    </td>
                    <td className="mono" style={{ color: httpTone, fontWeight: 600 }}>
                      {row.latestHttpStatus !== null ? row.latestHttpStatus : 'ERR / NULL'}
                    </td>
                    <td className="mono">{row.totalItemsScanned.toLocaleString()}</td>
                    <td
                      className="mono"
                      style={{
                        color:
                          row.totalEligibleFound > 0
                            ? 'var(--status-applied-text)'
                            : 'var(--text-muted)',
                        fontWeight: 700,
                      }}
                    >
                      {row.totalEligibleFound}
                    </td>
                    <td className="notes-cell">
                      {row.diagnosticReason && (
                        <div
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            color:
                              row.latestStatus === 'blocked' || row.latestStatus === 'error'
                                ? 'var(--status-err-text)'
                                : 'var(--status-warn-text)',
                            marginBottom: 4,
                          }}
                        >
                          {row.diagnosticReason}
                        </div>
                      )}
                      <div>{row.latestNotes}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
