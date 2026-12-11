import { Calendar, Check, ExternalLink, FileText, MapPin, Pin } from 'lucide-react';
import {
  formatPostedDate,
  formatRelativeDays,
  formatSeniorityLabel,
} from '../../lib/formatters';
import {
  getJobGeoArrangement,
  getJobTrack,
  hasVisaOrRelocation,
} from '../../lib/jobCategories';
import type { JobRecord, JobUserEntry } from '../../types/jobs';
import {
  GeoBadge,
  HimalayasAttribution,
  PinnedBadge,
  RoleTrackBadge,
  ScoreBadge,
  UserStatusBadge,
  VisaRelocationBadge,
  WorkplaceBadge,
} from '../ui/Badges';

interface RawJobCardProps {
  job: JobRecord;
  userState: JobUserEntry;
  onInspect: (job: JobRecord) => void;
  onPin: (job: JobRecord) => void;
}

export function RawJobCard({ job, userState, onInspect, onPin }: RawJobCardProps) {
  const pinned = userState.pinned === true;
  const topStack = job.parsed.techStack.slice(0, 4);
  const extraStackCount = Math.max(0, job.parsed.techStack.length - 4);
  const relativeAge = formatRelativeDays(job.fetchedAt || job.postedAt);
  const track = getJobTrack(job);
  const geo = getJobGeoArrangement(job);
  const showVisaBadge = hasVisaOrRelocation(job);

  return (
    <article
      className="job-card raw-job-card"
      aria-label={`${job.title} at ${job.company}, unverified discovery summary`}
    >
      <div className="job-card-top">
        <div className="job-card-badges">
          <ScoreBadge score={job.match.score} />
          <UserStatusBadge status={userState.status} />
          {pinned && <PinnedBadge />}
          {showVisaBadge && <VisaRelocationBadge />}
        </div>
        <RoleTrackBadge track={track} />
      </div>

      <div className="job-card-heading">
        <h3 className="job-card-title">{job.title}</h3>
        <div className="job-card-company-row">
          <span className="job-card-company">{job.company}</span>
          <span className="job-card-exp mono">· {formatSeniorityLabel(job.seniority)}</span>
          {job.experienceYears && job.experienceYears !== 'Not stated' && (
            <span className="job-card-exp mono">· {job.experienceYears}</span>
          )}
        </div>
      </div>

      <div className="job-card-meta">
        <GeoBadge geo={geo} />
        <span className="meta-piece">
          <MapPin size={12} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
          <span>{job.location}</span>
        </span>
        <WorkplaceBadge workplaceType={job.workplaceType} />
        <span className="pill pill-subtle">{job.source}</span>
        <HimalayasAttribution source={job.source} applyUrl={job.applyUrl} />
      </div>

      {topStack.length > 0 && (
        <div className="tech-stack-row" aria-label="Top technologies">
          {topStack.map((tech) => (
            <span key={tech} className="tech-tag">
              {tech}
            </span>
          ))}
          {extraStackCount > 0 && (
            <span className="tech-tag tech-tag-more">+{extraStackCount}</span>
          )}
        </div>
      )}

      <div className="job-card-footer">
        <div className="job-card-footer-left">
          <span className="meta-piece mono">
            <Calendar size={11} aria-hidden="true" />
            {formatPostedDate(job.postedAt)}
            {relativeAge ? ` (${relativeAge})` : ''}
          </span>
          <span className="pill pill-subtle" title="Raw discovery summary; open the listing to verify">
            Unverified summary
          </span>
        </div>
      </div>

      <div className="raw-card-actions">
        <button
          type="button"
          className="btn btn-sm raw-pin-btn"
          onClick={() => onPin(job)}
          disabled={pinned}
        >
          {pinned ? (
            <>
              <Check size={13} aria-hidden="true" />
              Pinned
            </>
          ) : (
            <>
              <Pin size={13} aria-hidden="true" />
              Pin to Radar
            </>
          )}
        </button>
        <button type="button" className="btn btn-sm" onClick={() => onInspect(job)}>
          <FileText size={13} aria-hidden="true" />
          Inspect
        </button>
        <a
          href={job.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-sm btn-primary raw-apply-btn"
        >
          Apply
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
