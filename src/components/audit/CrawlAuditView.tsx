import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { formatCairoTimestamp } from '../../lib/formatters';
import type { CrawlLogDataset } from '../../types/crawlLog';
import { SourceHealthMatrix } from './SourceHealthMatrix';
import { SweepTimeline } from './SweepTimeline';

interface CrawlAuditViewProps {
  dataset: CrawlLogDataset | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onNotify: (msg: string) => void;
}

export function CrawlAuditView({
  dataset,
  loading,
  error,
  onRetry,
  onNotify,
}: CrawlAuditViewProps) {
  const [selectedSource, setSelectedSource] = useState<string>('all');

  if (loading && !dataset) {
    return (
      <div>
        <div className="view-header">
          <div>
            <p className="view-eyebrow mono">TELEMETRY &amp; DIAGNOSTICS</p>
            <h2 className="view-title">Sources &amp; Crawl Log</h2>
            <p className="view-subtitle">Loading rolling 5-day crawl telemetry...</p>
          </div>
        </div>
        <div className="skeleton-grid">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="skeleton-card" style={{ height: 140 }}>
              <div className="skeleton-line" style={{ width: '50%' }} />
              <div className="skeleton-line" style={{ width: '80%', height: 24 }} />
              <div className="skeleton-line" style={{ width: '65%' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error && !dataset) {
    return (
      <div className="state-panel" role="alert">
        <h2 className="state-panel-title">Failed to load crawl audit log</h2>
        <p className="state-panel-desc">{error}</p>
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" />
          Retry Fetch
        </button>
      </div>
    );
  }

  const runs = dataset?.runs ?? [];

  return (
    <div>
      <div className="view-header">
        <div>
          <p className="view-eyebrow mono">ROLLING {dataset?.retentionDays ?? 5}-DAY AUDIT</p>
          <h2 className="view-title">Sources &amp; Crawl Log</h2>
          <p className="view-subtitle">
            Every source, API call, browser crawl, HTTP status, and diagnostic note · Updated{' '}
            <span className="mono">
              {dataset?.lastUpdated ? formatCairoTimestamp(dataset.lastUpdated) : '—'}
            </span>
          </p>
        </div>
      </div>

      {runs.length === 0 ? (
        <div className="state-panel">
          <h3 className="state-panel-title">No crawl runs recorded yet</h3>
          <p className="state-panel-desc">
            <code>data/crawl-log.json</code> currently has no logged sweep runs.
          </p>
        </div>
      ) : (
        <>
          <SourceHealthMatrix
            runs={runs}
            retentionDays={dataset?.retentionDays ?? 5}
            selectedSource={selectedSource}
            onSelectSource={setSelectedSource}
          />
          <SweepTimeline
            runs={runs}
            selectedSource={selectedSource}
            onSelectSource={setSelectedSource}
            onNotify={onNotify}
          />
        </>
      )}
    </div>
  );
}
