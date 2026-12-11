import { Activity, RefreshCw, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { formatCairoTimestamp } from '../../lib/formatters';
import { motionTokens, useMotionConfig } from '../../lib/motionTokens';

export type ActiveView = 'jobs' | 'audit';

interface TopNavProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  totalJobs: number;
  highMatchCount: number;
  sourcesCheckedCount: number;
  auditIssuesCount: number;
  lastUpdated: string;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function TopNav({
  activeView,
  onSelectView,
  totalJobs,
  highMatchCount,
  sourcesCheckedCount,
  auditIssuesCount,
  lastUpdated,
  onRefresh,
  isRefreshing,
}: TopNavProps) {
  const motionCfg = useMotionConfig();

  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9.5" stroke="#F3EAD8" strokeOpacity="0.32" strokeWidth="1.25" />
              <circle cx="12" cy="12" r="5" stroke="#FFD60A" strokeOpacity="0.82" strokeWidth="1.25" />
              <circle cx="12" cy="12" r="2" fill="#FFD60A" />
              <line x1="12" y1="2.5" x2="12" y2="7" stroke="#FFD60A" strokeWidth="1.25" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">SOC Job Radar</h1>
              <span className="brand-tag mono">SOC L1 / AUDIT</span>
            </div>
            <p className="brand-subtitle">
              SOC L1 • SIEM • Incident Response • Arab Countries &amp; International Remote
            </p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary sections">
          <button
            type="button"
            className={`nav-tab ${activeView === 'jobs' ? 'is-active' : ''}`}
            onClick={() => onSelectView('jobs')}
            aria-current={activeView === 'jobs' ? 'page' : undefined}
          >
            {activeView === 'jobs' && (
              <motion.span
                layoutId="active-nav-indicator"
                className="nav-tab-pill-bg"
                transition={{
                  duration: motionCfg.fast,
                  ease: motionTokens.easing.smooth,
                }}
              />
            )}
            <span className="nav-tab-content">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Jobs Radar</span>
              <span className="nav-tab-count mono">{totalJobs}</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-tab ${activeView === 'audit' ? 'is-active' : ''}`}
            onClick={() => onSelectView('audit')}
            aria-current={activeView === 'audit' ? 'page' : undefined}
          >
            {activeView === 'audit' && (
              <motion.span
                layoutId="active-nav-indicator"
                className="nav-tab-pill-bg"
                transition={{
                  duration: motionCfg.fast,
                  ease: motionTokens.easing.smooth,
                }}
              />
            )}
            <span className="nav-tab-content">
              <Activity size={15} aria-hidden="true" />
              <span>Sources &amp; Crawl Log</span>
              {auditIssuesCount > 0 ? (
                <span className="nav-tab-count nav-tab-count-warn mono" title="Source checks with issues">
                  {auditIssuesCount} issues
                </span>
              ) : (
                <span className="nav-tab-count mono">{sourcesCheckedCount}</span>
              )}
            </span>
          </button>
        </nav>

        <div className="telemetry-strip">
          <div className="telemetry-item">
            <span className="telemetry-label">Total Jobs</span>
            <span className="telemetry-value mono">{totalJobs}</span>
          </div>
          <div className="telemetry-divider" aria-hidden="true" />
          <div className="telemetry-item">
            <span className="telemetry-label">80%+ Match</span>
            <span className="telemetry-value telemetry-accent mono">{highMatchCount}</span>
          </div>
          <div className="telemetry-divider" aria-hidden="true" />
          <div className="telemetry-item">
            <span className="telemetry-label">Sources</span>
            <span className="telemetry-value mono">{sourcesCheckedCount}</span>
          </div>
          <div className="telemetry-divider" aria-hidden="true" />
          <div className="telemetry-item telemetry-updated">
            <span className="telemetry-label">Updated</span>
            <span className="telemetry-value mono" title={lastUpdated || undefined}>
              {lastUpdated ? formatCairoTimestamp(lastUpdated, true) : '—'}
            </span>
          </div>
          <button
            type="button"
            className="btn-icon btn-icon-emerald"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Reload JSON datasets"
            aria-label="Reload JSON datasets"
          >
            <RefreshCw size={14} className={isRefreshing ? 'spin-slow' : ''} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
