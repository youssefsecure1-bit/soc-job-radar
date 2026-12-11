import type { CSSProperties } from 'react';
import { ArrowDownWideNarrow, CalendarArrowDown, RotateCcw, Search, X } from 'lucide-react';
import type { AgeWindow } from '../../lib/jobAge';
import {
  GEO_ARRANGEMENT_OPTIONS,
  ROLE_TRACK_OPTIONS,
  SIEM_SKILL_OPTIONS,
} from '../../lib/jobCategories';
import type {
  RoleTrack,
  Seniority,
  SiemSkillId,
  UserJobStatus,
  WorkplaceType,
} from '../../types/jobs';
import { AgeWindowFilter } from './AgeWindowFilter';

export type SeniorityTab = 'all' | Seniority;
export type RoleTrackTab = 'all' | RoleTrack;
export type GeoFilter = 'all' | 'arab' | 'international-remote';
export type WorkplaceFilter = 'all' | Exclude<WorkplaceType, 'unspecified'>;
export type UserStatusFilter = 'all' | UserJobStatus;
export type JobSortKey = 'score' | 'postedAt';

export interface JobsFilterState {
  seniority: SeniorityTab;
  roleTrack: RoleTrackTab;
  geo: GeoFilter;
  skills: SiemSkillId[];
  hideMuseRoles: boolean;
  workplace: WorkplaceFilter;
  source: string;
  userStatus: UserStatusFilter;
  minScore: number;
  search: string;
  sortBy: JobSortKey;
  ageWindow: AgeWindow;
}

interface JobFiltersBarProps {
  filters: JobsFilterState;
  onChange: (next: Partial<JobsFilterState>) => void;
  onReset: () => void;
  seniorityCounts: Record<SeniorityTab, number>;
  trackCounts: Record<RoleTrackTab, number>;
  geoCounts: Record<GeoFilter, number>;
  skillCounts: Record<SiemSkillId, number>;
  sourceOptions: Array<{ source: string; count: number }>;
  visibleCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  isUnfiltered: boolean;
}

const CORE_SENIORITY_TABS: Array<{ id: SeniorityTab; label: string }> = [
  { id: 'all', label: 'All Entry-Level' },
  { id: 'internship', label: 'Intern / Trainee' },
  { id: 'fresh-grad', label: 'Fresh Graduate' },
  { id: 'fresh-junior', label: 'Junior / Entry-Level (0–2 yrs)' },
];

const WORKPLACE_OPTIONS: Array<{ id: WorkplaceFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'remote', label: 'Remote' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'onsite', label: 'On-site' },
];

const USER_STATUS_OPTIONS: Array<{ id: UserStatusFilter; label: string }> = [
  { id: 'all', label: 'All Statuses' },
  { id: 'new', label: 'New' },
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'interview', label: 'Interview' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'skipped', label: 'Skipped' },
];

export function JobFiltersBar({
  filters,
  onChange,
  onReset,
  seniorityCounts,
  trackCounts,
  geoCounts,
  skillCounts,
  sourceOptions,
  visibleCount,
  totalCount,
  hasActiveFilters,
  isUnfiltered,
}: JobFiltersBarProps) {
  const seniorityTabs =
    seniorityCounts.unspecified > 0
      ? [...CORE_SENIORITY_TABS, { id: 'unspecified' as SeniorityTab, label: 'Level Unspecified' }]
      : CORE_SENIORITY_TABS;

  const trackTabs: Array<{ id: RoleTrackTab; label: string }> = [
    { id: 'all', label: 'All' },
    ...ROLE_TRACK_OPTIONS,
  ];

  function toggleSkill(skillId: SiemSkillId) {
    const exists = filters.skills.includes(skillId);
    const nextSkills = exists
      ? filters.skills.filter((s) => s !== skillId)
      : [...filters.skills, skillId];
    onChange({ skills: nextSkills });
  }

  return (
    <section className="filters-shell" aria-label="Job filters and sorting">
      <div className="filter-group-block">
        <span className="filter-group-label">Experience Level (SOC T1 / Entry-Level Only)</span>
        <div className="seniority-tabs" role="tablist" aria-label="Experience level categories">
          {seniorityTabs.map((tab) => {
            const isActive = filters.seniority === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`seniority-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => onChange({ seniority: tab.id })}
              >
                <span>{tab.label}</span>
                <span className="seniority-tab-count mono">{seniorityCounts[tab.id] ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-group-block">
        <span className="filter-group-label">Role / Track</span>
        <div className="seniority-tabs category-tabs" role="tablist" aria-label="Role track categories">
          {trackTabs.map((tab) => {
            const isActive = filters.roleTrack === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`seniority-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => onChange({ roleTrack: tab.id })}
              >
                <span>{tab.label}</span>
                <span className="seniority-tab-count mono">{trackCounts[tab.id] ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-group-block">
        <span className="filter-group-label">Geography &amp; Work Arrangement</span>
        <div className="seniority-tabs category-tabs" role="tablist" aria-label="Geography filter">
          {GEO_ARRANGEMENT_OPTIONS.map((opt) => {
            const isActive = filters.geo === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`seniority-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => onChange({ geo: opt.id })}
              >
                <span>{opt.label}</span>
                <span className="seniority-tab-count mono">{geoCounts[opt.id] ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-group-block">
        <span className="filter-group-label">SIEM &amp; Core Skills</span>
        <div className="skill-pills-row" role="group" aria-label="SIEM and core skill filters">
          {SIEM_SKILL_OPTIONS.map((skill) => {
            const isSelected = filters.skills.includes(skill.id);
            return (
              <button
                key={skill.id}
                type="button"
                aria-pressed={isSelected}
                className={`skill-filter-pill ${isSelected ? 'is-active' : ''}`}
                onClick={() => toggleSkill(skill.id)}
              >
                <span>{skill.label}</span>
                <span className="seniority-tab-count mono">{skillCounts[skill.id] ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filters-age-row">
        <span className="filters-age-label">Job Age</span>
        <AgeWindowFilter
          value={filters.ageWindow}
          onChange={(ageWindow) => onChange({ ageWindow })}
        />
        {isUnfiltered && (
          <label
            className="toggle-control hide-muse-toggle"
            title="Hide discovery roles that are already present in Muse Filtered"
          >
            <input
              type="checkbox"
              checked={filters.hideMuseRoles}
              onChange={(e) => onChange({ hideMuseRoles: e.target.checked })}
              aria-label="Hide roles already in Muse Filtered"
            />
            <span className="toggle-track" aria-hidden="true">
              <span className="toggle-thumb" />
            </span>
            <span>Hide roles already in Muse Filtered</span>
          </label>
        )}
      </div>

      <div className="filters-row">
        <div className="search-box">
          <Search size={14} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="input-control search-input"
            placeholder="Search role, company, location, Splunk, QRadar, Wazuh..."
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            aria-label="Search jobs by keyword"
          />
          {filters.search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onChange({ search: '' })}
              aria-label="Clear search query"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="segmented-group" role="group" aria-label="Workplace filter">
          {WORKPLACE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`segmented-btn ${filters.workplace === opt.id ? 'is-active' : ''}`}
              onClick={() => onChange({ workplace: opt.id })}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="select-wrap">
          <label htmlFor="job-source-filter" className="select-label">
            Source
          </label>
          <select
            id="job-source-filter"
            className="select-control"
            value={filters.source}
            onChange={(e) => onChange({ source: e.target.value })}
          >
            <option value="all">All Sources</option>
            {sourceOptions.map((opt) => (
              <option key={opt.source} value={opt.source}>
                {opt.source} ({opt.count})
              </option>
            ))}
          </select>
        </div>

        <div className="select-wrap">
          <label htmlFor="job-status-filter" className="select-label">
            Status
          </label>
          <select
            id="job-status-filter"
            className="select-control"
            value={filters.userStatus}
            onChange={(e) => onChange({ userStatus: e.target.value as UserStatusFilter })}
          >
            {USER_STATUS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="score-slider-wrap">
          <div className="score-slider-header">
            <label htmlFor="min-score-slider">Min Match Score</label>
            <span className="score-slider-val mono">≥ {filters.minScore}%</span>
          </div>
          <input
            id="min-score-slider"
            type="range"
            min={0}
            max={95}
            step={5}
            value={filters.minScore}
            onChange={(e) => onChange({ minScore: Number(e.target.value) })}
            className="range-slider"
            style={{ '--slider-pct': `${(filters.minScore / 95) * 100}%` } as CSSProperties}
          />
        </div>

        <div className="segmented-group" role="group" aria-label="Sort jobs">
          <button
            type="button"
            className={`segmented-btn ${filters.sortBy === 'score' ? 'is-active' : ''}`}
            onClick={() => onChange({ sortBy: 'score' })}
            title="Sort by Match Score descending"
          >
            <ArrowDownWideNarrow size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Match
          </button>
          <button
            type="button"
            className={`segmented-btn ${filters.sortBy === 'postedAt' ? 'is-active' : ''}`}
            onClick={() => onChange({ sortBy: 'postedAt' })}
            title="Sort by Posted Date descending"
          >
            <CalendarArrowDown size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Newest
          </button>
        </div>
      </div>

      <div className="filters-footer">
        <span>
          Showing <strong className="mono" style={{ color: 'var(--text-primary)' }}>{visibleCount}</strong> of{' '}
          <span className="mono">{totalCount}</span>{' '}
          {isUnfiltered ? 'discovered roles' : 'curated SOC / entry-level roles'} · Ranked by{' '}
          {filters.sortBy === 'score' ? 'match score descending' : 'posted date descending'}
          {isUnfiltered && (
            <span>
              {' · '}
              {filters.hideMuseRoles ? 'hiding roles already in Muse Filtered' : 'showing all discovered roles'}
            </span>
          )}
        </span>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
            <RotateCcw size={12} aria-hidden="true" />
            Reset filters
          </button>
        )}
      </div>
    </section>
  );
}
