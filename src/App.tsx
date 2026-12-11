import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CrawlAuditView } from './components/audit/CrawlAuditView';
import { JobsRadarView, type JobsRadarMode } from './components/jobs/JobsRadarView';
import { TopNav, type ActiveView } from './components/layout/TopNav';
import { useJobUserState } from './hooks/useJobUserState';
import { isCrawlIssueStatus } from './lib/formatters';
import { isSameJob } from './lib/jobIdentity';
import { motionTokens, useMotionConfig } from './lib/motionTokens';
import { fetchCrawlLogDataset } from './services/crawlLogService';
import { fetchJobsDataset, fetchRawJobsDataset } from './services/jobsService';
import type { CrawlLogDataset } from './types/crawlLog';
import type { JobsDataset, RawJobsDataset } from './types/jobs';

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('jobs');
  const [radarMode, setRadarMode] = useState<JobsRadarMode>('filtered');
  const [jobsDataset, setJobsDataset] = useState<JobsDataset | null>(null);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState<string | null>(null);

  const [crawlDataset, setCrawlDataset] = useState<CrawlLogDataset | null>(null);
  const [crawlLoading, setCrawlLoading] = useState(true);
  const [crawlError, setCrawlError] = useState<string | null>(null);

  const [rawDataset, setRawDataset] = useState<RawJobsDataset | null>(null);
  const [rawLoading, setRawLoading] = useState(true);
  const [rawError, setRawError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const motionCfg = useMotionConfig();
  const {
    getJobState,
    setJobStatus,
    setJobNotes,
    pinJob,
    snapshots,
    exportBackup,
    importBackup,
  } = useJobUserState();

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const loadAll = useCallback(async (signal?: AbortSignal) => {
    setJobsLoading(true);
    setCrawlLoading(true);
    setRawLoading(true);
    setJobsError(null);
    setCrawlError(null);
    setRawError(null);

    const [jobsResult, crawlResult, rawResult] = await Promise.allSettled([
      fetchJobsDataset(signal),
      fetchCrawlLogDataset(signal),
      fetchRawJobsDataset(signal),
    ]);

    if (signal?.aborted) return;

    if (jobsResult.status === 'fulfilled') {
      setJobsDataset(jobsResult.value);
    } else {
      setJobsError(
        jobsResult.reason instanceof Error
          ? jobsResult.reason.message
          : 'Unexpected error loading jobs.json',
      );
    }
    setJobsLoading(false);

    if (crawlResult.status === 'fulfilled') {
      setCrawlDataset(crawlResult.value);
    } else {
      setCrawlError(
        crawlResult.reason instanceof Error
          ? crawlResult.reason.message
          : 'Unexpected error loading crawl-log.json',
      );
    }
    setCrawlLoading(false);

    if (rawResult.status === 'fulfilled') {
      setRawDataset(rawResult.value);
    } else {
      setRawError(
        rawResult.reason instanceof Error
          ? rawResult.reason.message
          : 'Unexpected error loading raw-jobs.json',
      );
    }
    setRawLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadAll(controller.signal);
    return () => {
      controller.abort();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [loadAll]);

  const radarDataset = useMemo<JobsDataset | null>(() => {
    if (!jobsDataset) return null;
    const merged = [...jobsDataset.jobs];

    for (const snapshot of Object.values(snapshots)) {
      if (merged.some((job) => isSameJob(job, snapshot))) continue;
      merged.push(snapshot);
    }

    return merged.length === jobsDataset.jobs.length ? jobsDataset : { ...jobsDataset, jobs: merged };
  }, [jobsDataset, snapshots]);

  const telemetry = useMemo(() => {
    const activeJobs =
      activeView === 'audit' || radarMode === 'filtered'
        ? radarDataset?.jobs ?? []
        : rawDataset?.jobs ?? [];
    const totalJobs = activeJobs.length;
    const highMatchCount = activeJobs.filter((j) => j.match.score >= 80).length;

    const crawlSources = new Set<string>();
    let auditIssuesCount = 0;
    for (const run of crawlDataset?.runs ?? []) {
      for (const entry of run.sourcesChecked) {
        crawlSources.add(entry.source);
        if (isCrawlIssueStatus(entry.status)) {
          auditIssuesCount += 1;
        }
      }
    }

    const sourcesCheckedCount =
      crawlSources.size > 0
        ? crawlSources.size
        : jobsDataset?.runSummary.sourcesChecked.length ?? 0;

    const lastUpdated =
      activeView === 'audit'
        ? crawlDataset?.lastUpdated || jobsDataset?.lastUpdated || ''
        : radarMode === 'unfiltered'
          ? rawDataset?.lastUpdated || jobsDataset?.lastUpdated || ''
          : jobsDataset?.lastUpdated || crawlDataset?.lastUpdated || '';

    return {
      totalJobs,
      highMatchCount,
      sourcesCheckedCount,
      auditIssuesCount,
      lastUpdated,
    };
  }, [radarDataset, jobsDataset, crawlDataset, rawDataset, activeView, radarMode]);

  return (
    <div className="app-shell">
      <TopNav
        activeView={activeView}
        onSelectView={setActiveView}
        totalJobs={telemetry.totalJobs}
        highMatchCount={telemetry.highMatchCount}
        sourcesCheckedCount={telemetry.sourcesCheckedCount}
        auditIssuesCount={telemetry.auditIssuesCount}
        lastUpdated={telemetry.lastUpdated}
        onRefresh={() => {
          void loadAll();
        }}
        isRefreshing={jobsLoading || crawlLoading || rawLoading}
      />

      <main className="main-container">
        <AnimatePresence mode="wait">
          {activeView === 'jobs' ? (
            <motion.div
              key="view-jobs"
              initial={{ opacity: 0, y: motionCfg.slideOffset }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -motionCfg.slideOffset }}
              transition={{ duration: motionCfg.fast, ease: motionTokens.easing.smooth }}
            >
              <JobsRadarView
                dataset={radarDataset}
                rawDataset={rawDataset}
                mode={radarMode}
                onModeChange={setRadarMode}
                loading={radarMode === 'filtered' ? jobsLoading : rawLoading}
                error={radarMode === 'filtered' ? jobsError : rawError}
                onRetry={() => {
                  void loadAll();
                }}
                getJobState={getJobState}
                onSetStatus={setJobStatus}
                onSetNotes={setJobNotes}
                onPinJob={pinJob}
                onExportBackup={exportBackup}
                onImportBackup={importBackup}
                onNotify={showToast}
              />
            </motion.div>
          ) : (
            <motion.div
              key="view-audit"
              initial={{ opacity: 0, y: motionCfg.slideOffset }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -motionCfg.slideOffset }}
              transition={{ duration: motionCfg.fast, ease: motionTokens.easing.smooth }}
            >
              <CrawlAuditView
                dataset={crawlDataset}
                loading={crawlLoading}
                error={crawlError}
                onRetry={() => {
                  void loadAll();
                }}
                onNotify={showToast}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence mode="wait">
        {toastMessage && (
          <motion.div
            key="toast-banner"
            className="toast-banner"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: motionCfg.slideOffset }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: motionCfg.slideOffset }}
            transition={{ duration: motionCfg.fast, ease: motionTokens.easing.smooth }}
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
