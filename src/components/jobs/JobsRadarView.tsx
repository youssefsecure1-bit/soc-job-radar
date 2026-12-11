import {
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { formatCairoTimestamp } from '../../lib/formatters';
import { matchesAgeWindow } from '../../lib/jobAge';
import {
  getJobGeoArrangement,
  getJobTrack,
  isExcludedSocRole,
  matchesSiemSkill,
  SIEM_SKILL_OPTIONS,
} from '../../lib/jobCategories';
import { canonicalizeUrl } from '../../lib/jobIdentity';
import { motionTokens, useMotionConfig } from '../../lib/motionTokens';
import type {
  JobRecord,
  JobsDataset,
  JobUserEntry,
  RawJobsDataset,
  Seniority,
  SiemSkillId,
  UserJobStatus,
} from '../../types/jobs';
import { JobCard } from './JobCard';
import { JobDetailDrawer } from './JobDetailDrawer';
import {
  JobFiltersBar,
  type GeoFilter,
  type JobsFilterState,
  type RoleTrackTab,
  type SeniorityTab,
} from './JobFiltersBar';
import { RawJobCard } from './RawJobCard';

export type JobsRadarMode = 'filtered' | 'unfiltered';

interface JobsRadarViewProps {
  dataset: JobsDataset | null;
  rawDataset: RawJobsDataset | null;
  mode: JobsRadarMode;
  onModeChange: (mode: JobsRadarMode) => void;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  getJobState: (jobId: string) => JobUserEntry;
  onSetStatus: (job: JobRecord, status: UserJobStatus) => void;
  onSetNotes: (jobId: string, notes: string) => void;
  onPinJob: (job: JobRecord) => void;
  onExportBackup: () => { entryCount: number; snapshotCount: number };
  onImportBackup: (
    file: File,
  ) => Promise<{ importedCount: number; importedSnapshotCount: number }>;
  onNotify: (message: string) => void;
}

const DEFAULT_FILTERS: JobsFilterState = {
  seniority: 'all',
  roleTrack: 'all',
  geo: 'all',
  skills: [],
  hideMuseRoles: false,
  workplace: 'all',
  source: 'all',
  userStatus: 'all',
  minScore: 0,
  search: '',
  sortBy: 'score',
  ageWindow: 'all',
};

function sortTimestamp(job: JobRecord): number {
  const timestamp = Date.parse(job.postedAt || job.fetchedAt || '');
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function matchesNonBucketFilters(
  job: JobRecord,
  filters: JobsFilterState,
  userStatus: UserJobStatus,
  hideMuseRoles: boolean,
  isAlreadyInMuse: (job: JobRecord) => boolean,
): boolean {
  if (
    isExcludedSocRole({
      title: job.title,
      seniority: job.seniority,
      experienceYears: job.experienceYears,
      location: job.location,
      workplaceType: job.workplaceType,
      descriptionFull: job.descriptionFull,
    })
  ) {
    return false;
  }

  if (hideMuseRoles && isAlreadyInMuse(job)) return false;
  if (filters.workplace !== 'all' && job.workplaceType !== filters.workplace) return false;
  if (filters.source !== 'all' && job.source !== filters.source) return false;
  if (filters.userStatus !== 'all' && userStatus !== filters.userStatus) return false;
  if (job.match.score < filters.minScore) return false;
  if (!matchesAgeWindow(job, filters.ageWindow)) return false;

  const q = filters.search.trim().toLowerCase();
  if (q) {
    const haystack = [
      job.title,
      job.company,
      job.location,
      job.source,
      job.descriptionFull,
      ...job.parsed.techStack,
      ...job.match.matchedSkills,
    ]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

function matchesSelectedSkills(job: JobRecord, selectedSkills: SiemSkillId[]): boolean {
  if (selectedSkills.length === 0) return true;
  return selectedSkills.some((skillId) => matchesSiemSkill(job, skillId));
}

export function JobsRadarView({
  dataset,
  rawDataset,
  mode,
  onModeChange,
  loading,
  error,
  onRetry,
  getJobState,
  onSetStatus,
  onSetNotes,
  onPinJob,
  onExportBackup,
  onImportBackup,
  onNotify,
}: JobsRadarViewProps) {
  const motionCfg = useMotionConfig();
  const [filters, setFilters] = useState<JobsFilterState>(DEFAULT_FILTERS);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUnfiltered = mode === 'unfiltered';
  const jobs = isUnfiltered ? rawDataset?.jobs ?? [] : dataset?.jobs ?? [];
  const museJobs = dataset?.jobs ?? [];

  const radarIds = useMemo(() => new Set(museJobs.map((job) => job.id)), [museJobs]);
  const radarUrls = useMemo(
    () =>
      new Set(
        museJobs.map((job) => canonicalizeUrl(job.applyUrl)).filter((url) => url.length > 0),
      ),
    [museJobs],
  );

  const isAlreadyInMuse = useCallback(
    (job: JobRecord): boolean =>
      radarIds.has(job.id) || radarUrls.has(canonicalizeUrl(job.applyUrl)),
    [radarIds, radarUrls],
  );

  const rawOnlyCount = useMemo(
    () => (rawDataset?.jobs ?? []).filter((job) => !isAlreadyInMuse(job)).length,
    [rawDataset, isAlreadyInMuse],
  );

  const sourceOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of jobs) {
      counts.set(job.source, (counts.get(job.source) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count || a.source.localeCompare(b.source));
  }, [jobs]);

  const { seniorityCounts, trackCounts, geoCounts, skillCounts, filteredJobs } = useMemo(() => {
    const seniorityCounts: Record<SeniorityTab, number> = {
      all: 0,
      internship: 0,
      'fresh-grad': 0,
      'fresh-junior': 0,
      unspecified: 0,
    };
    const trackCounts: Record<RoleTrackTab, number> = {
      all: 0,
      'soc-l1': 0,
      'junior-cyber': 0,
      'it-support': 0,
      'networking-noc': 0,
      'grc-infosec': 0,
    };
    const geoCounts: Record<GeoFilter, number> = {
      all: 0,
      arab: 0,
      'international-remote': 0,
    };
    const skillCounts: Record<SiemSkillId, number> = {
      splunk: 0,
      qradar: 0,
      wazuh: 0,
      sentinel: 0,
      elastic: 0,
      'linux-windows': 0,
      'networking-firewalls': 0,
      'grc-iso27001': 0,
    };

    const hideMuseRoles = isUnfiltered && filters.hideMuseRoles;
    const matchingBase: JobRecord[] = [];

    for (const job of jobs) {
      const userStatus = getJobState(job.id).status;
      if (!matchesNonBucketFilters(job, filters, userStatus, hideMuseRoles, isAlreadyInMuse)) {
        continue;
      }
      matchingBase.push(job);

      const track = getJobTrack(job);
      const geo = getJobGeoArrangement(job);
      const matchesSkills = matchesSelectedSkills(job, filters.skills);
      const matchesGeo = filters.geo === 'all' || geo === filters.geo;
      const matchesTrack = filters.roleTrack === 'all' || track === filters.roleTrack;
      const matchesSeniority = filters.seniority === 'all' || job.seniority === filters.seniority;

      if (matchesGeo && matchesSkills && matchesTrack) {
        seniorityCounts.all += 1;
        seniorityCounts[job.seniority as Seniority] =
          (seniorityCounts[job.seniority as Seniority] ?? 0) + 1;
      }

      if (matchesSeniority && matchesGeo && matchesSkills) {
        trackCounts.all += 1;
        trackCounts[track] += 1;
      }

      if (matchesSeniority && matchesTrack && matchesSkills) {
        geoCounts.all += 1;
        if (geo === 'arab' || geo === 'international-remote') {
          geoCounts[geo] += 1;
        }
      }

      if (matchesSeniority && matchesTrack && matchesGeo) {
        for (const opt of SIEM_SKILL_OPTIONS) {
          if (matchesSiemSkill(job, opt.id)) {
            skillCounts[opt.id] += 1;
          }
        }
      }
    }

    const bucketFiltered = matchingBase.filter((job) => {
      const track = getJobTrack(job);
      const geo = getJobGeoArrangement(job);
      return (
        (filters.seniority === 'all' || job.seniority === filters.seniority) &&
        (filters.roleTrack === 'all' || track === filters.roleTrack) &&
        (filters.geo === 'all' || geo === filters.geo) &&
        matchesSelectedSkills(job, filters.skills)
      );
    });

    const sorted = [...bucketFiltered].sort((a, b) => {
      const scoreDiff = b.match.score - a.match.score;
      const dateDiff = sortTimestamp(b) - sortTimestamp(a);
      if (filters.sortBy === 'postedAt') {
        if (dateDiff !== 0) return dateDiff;
        if (scoreDiff !== 0) return scoreDiff;
        return a.title.localeCompare(b.title);
      }
      if (scoreDiff !== 0) return scoreDiff;
      if (dateDiff !== 0) return dateDiff;
      return a.title.localeCompare(b.title);
    });

    return { seniorityCounts, trackCounts, geoCounts, skillCounts, filteredJobs: sorted };
  }, [jobs, filters, getJobState, isUnfiltered, isAlreadyInMuse]);

  const selectedJob = useMemo(
    () => (selectedJobId ? jobs.find((job) => job.id === selectedJobId) ?? null : null),
    [jobs, selectedJobId],
  );

  const hasActiveFilters =
    filters.seniority !== 'all' ||
    filters.roleTrack !== 'all' ||
    filters.geo !== 'all' ||
    filters.skills.length > 0 ||
    filters.workplace !== 'all' ||
    filters.source !== 'all' ||
    filters.userStatus !== 'all' ||
    filters.minScore > 0 ||
    filters.search.trim().length > 0 ||
    filters.ageWindow !== 'all' ||
    (isUnfiltered && filters.hideMuseRoles);

  const activeDatasetReady = isUnfiltered ? rawDataset !== null : dataset !== null;
  const showSkeleton = loading && !activeDatasetReady;
  const showError = error !== null && !activeDatasetReady;

  const modeOptions = [
    {
      id: 'filtered' as const,
      label: 'Muse Filtered',
      count: dataset?.jobs.length ?? 0,
      icon: Sparkles,
    },
    {
      id: 'unfiltered' as const,
      label: 'All Unfiltered',
      count: rawDataset?.jobs.length ?? 0,
      icon: Layers,
    },
  ];

  function updateFilters(patch: Partial<JobsFilterState>) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  function handleToggleSave(job: JobRecord) {
    const current = getJobState(job.id).status;
    onSetStatus(job, current === 'saved' ? 'new' : 'saved');
  }

  function handlePin(job: JobRecord) {
    if (getJobState(job.id).pinned) return;
    onPinJob(job);
    onNotify(`Pinned "${job.title}" to Jobs Radar.`);
  }

  function handleExport() {
    const { entryCount, snapshotCount } = onExportBackup();
    onNotify(
      `Exported ${entryCount} tracked job record${entryCount === 1 ? '' : 's'} and ${snapshotCount} preserved snapshot${snapshotCount === 1 ? '' : 's'} to JSON.`,
    );
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { importedCount, importedSnapshotCount } = await onImportBackup(file);
      onNotify(
        `Imported ${importedCount} tracked job state${importedCount === 1 ? '' : 's'} and ${importedSnapshotCount} preserved snapshot${importedSnapshotCount === 1 ? '' : 's'}.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse backup JSON.';
      onNotify(`Import error: ${msg}`);
    }
  }

  return (
    <div>
      <div className="view-header">
        <div>
          <p className="view-eyebrow mono">
            {isUnfiltered ? 'UNFILTERED DISCOVERY STREAM' : 'SOC TIER 1 / ENTRY-LEVEL RADAR'}
          </p>
          <h2 className="view-title">Jobs Radar</h2>
          <p className="view-subtitle">
            {isUnfiltered ? (
              <>
                {jobs.length} discovered roles · {rawOnlyCount} not yet in Muse Filtered · Updated{' '}
                <span className="mono">
                  {rawDataset?.lastUpdated ? formatCairoTimestamp(rawDataset.lastUpdated) : '—'}
                </span>
                {(rawDataset?.skippedCount ?? 0) > 0 && (
                  <span className="view-skipped-note mono">
                    ({rawDataset?.skippedCount} excluded or malformed item
                    {rawDataset?.skippedCount === 1 ? '' : 's'} skipped)
                  </span>
                )}
              </>
            ) : (
              <>
                {dataset?.runSummary.newAddedToday ?? 0} added in latest sweep · Updated{' '}
                <span className="mono">
                  {dataset?.lastUpdated ? formatCairoTimestamp(dataset.lastUpdated) : '—'}
                </span>
                {(dataset?.skippedCount ?? 0) > 0 && (
                  <span className="view-skipped-note mono">
                    ({dataset?.skippedCount} excluded or malformed item
                    {dataset?.skippedCount === 1 ? '' : 's'} skipped)
                  </span>
                )}
              </>
            )}
          </p>
        </div>

        <div className="hero-controls">
          <div className="mode-switch" role="group" aria-label="Jobs Radar mode">
            {modeOptions.map((option) => {
              const isActive = mode === option.id;
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isActive}
                  className={`mode-switch-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => onModeChange(option.id)}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-mode-indicator"
                      className="mode-switch-pill-bg"
                      transition={{
                        duration: motionCfg.fast,
                        ease: motionTokens.easing.smooth,
                      }}
                    />
                  )}
                  <span className="mode-switch-content">
                    <Icon size={14} aria-hidden="true" />
                    <span>{option.label}</span>
                    <span className="mode-switch-count mono">{option.count}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="backup-actions">
            <button type="button" className="btn btn-sm btn-on-emerald" onClick={handleExport}>
              <Download size={13} aria-hidden="true" />
              Export State
            </button>
            <button
              type="button"
              className="btn btn-sm btn-on-emerald"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} aria-hidden="true" />
              Import State
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleFileSelected}
            />
          </div>
        </div>
      </div>

      {showSkeleton ? (
        <div className="skeleton-grid" aria-busy="true" aria-label="Loading job listings">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="skeleton-card">
              <div className="skeleton-line" style={{ width: '44%' }} />
              <div className="skeleton-line" style={{ width: '82%', height: 20 }} />
              <div className="skeleton-line" style={{ width: '58%' }} />
              <div className="skeleton-line" style={{ width: '90%', marginTop: 'auto' }} />
            </div>
          ))}
        </div>
      ) : showError ? (
        <div className="state-panel" role="alert">
          <h2 className="state-panel-title">
            {isUnfiltered
              ? 'Failed to load the raw discovery feed'
              : 'Failed to load jobs dataset'}
          </h2>
          <p className="state-panel-desc">{error}</p>
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" />
            Retry Fetch
          </button>
        </div>
      ) : (
        <>
          {!isUnfiltered && dataset?.runSummary.notes && (
            <div className="sweep-notes-panel">
              <button
                type="button"
                className="sweep-notes-toggle"
                onClick={() => setNotesExpanded((prev) => !prev)}
                aria-expanded={notesExpanded}
              >
                <span>
                  <strong style={{ color: 'var(--text-primary)' }}>Latest Sweep Summary:</strong>{' '}
                  {dataset.runSummary.totalJobs} verified roles across{' '}
                  {dataset.runSummary.sourcesChecked.length} sources
                </span>
                {notesExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {notesExpanded && <div className="sweep-notes-body">{dataset.runSummary.notes}</div>}
            </div>
          )}

          <JobFiltersBar
            filters={filters}
            onChange={updateFilters}
            onReset={() => setFilters(DEFAULT_FILTERS)}
            seniorityCounts={seniorityCounts}
            trackCounts={trackCounts}
            geoCounts={geoCounts}
            skillCounts={skillCounts}
            sourceOptions={sourceOptions}
            visibleCount={filteredJobs.length}
            totalCount={jobs.length}
            hasActiveFilters={hasActiveFilters}
            isUnfiltered={isUnfiltered}
          />

          {jobs.length === 0 ? (
            <div className="state-panel">
              <h3 className="state-panel-title">
                {isUnfiltered ? 'No raw jobs available yet' : 'No SOC / Cybersecurity jobs available yet'}
              </h3>
              <p className="state-panel-desc">
                {isUnfiltered ? (
                  <>
                    <code>data/raw-jobs.json</code> is ready and empty. Run a Muse sweep to
                    populate discovered entry-level cybersecurity roles.
                  </>
                ) : (
                  <>
                    <code>data/jobs.json</code> is ready and empty. Connect Muse to start sweeping
                    SOC L1 and entry-level cybersecurity roles, or check Sources &amp; Crawl Log.
                  </>
                )}
              </p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="state-panel">
              <h3 className="state-panel-title">No matching jobs under current filters</h3>
              <p className="state-panel-desc">
                Try clearing the search, widening the age window, or{' '}
                {isUnfiltered && filters.hideMuseRoles
                  ? 'showing roles already in Muse Filtered.'
                  : 'adjusting your role track, geography, or SIEM skill filters.'}
              </p>
              {isUnfiltered && filters.hideMuseRoles ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => updateFilters({ hideMuseRoles: false })}
                >
                  Show roles already in Muse Filtered
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                >
                  Reset All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="jobs-grid">
              {filteredJobs.map((job) =>
                isUnfiltered ? (
                  <RawJobCard
                    key={job.id}
                    job={job}
                    userState={getJobState(job.id)}
                    onInspect={(selected) => setSelectedJobId(selected.id)}
                    onPin={handlePin}
                  />
                ) : (
                  <JobCard
                    key={job.id}
                    job={job}
                    userState={getJobState(job.id)}
                    referenceTimestamp={dataset?.lastUpdated}
                    onSelect={(selected) => setSelectedJobId(selected.id)}
                    onToggleSave={handleToggleSave}
                  />
                ),
              )}
            </div>
          )}
        </>
      )}

      <AnimatePresence mode="wait">
        {selectedJob && (
          <JobDetailDrawer
            key={selectedJob.id}
            job={selectedJob}
            userState={getJobState(selectedJob.id)}
            onClose={() => setSelectedJobId(null)}
            onSetStatus={onSetStatus}
            onSetNotes={onSetNotes}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
