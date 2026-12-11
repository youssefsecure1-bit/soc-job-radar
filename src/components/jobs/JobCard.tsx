import { ArrowUpRight, Bookmark, Calendar, FileText, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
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
import { motionTokens, useMotionConfig } from '../../lib/motionTokens';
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

interface JobCardProps {
  job: JobRecord;
  userState: JobUserEntry;
  referenceTimestamp?: string;
  onSelect: (job: JobRecord) => void;
  onToggleSave: (job: JobRecord) => void;
}

export function JobCard({
  job,
  userState,
  referenceTimestamp,
  onSelect,
  onToggleSave,
}: JobCardProps) {
  const motionCfg = useMotionConfig();
  const isSaved = userState.status === 'saved';
  const hasNotes = userState.notes.trim().length > 0;
  const topStack = job.parsed.techStack.slice(0, 4);
  const extraStackCount = Math.max(0, job.parsed.techStack.length - 4);
  const relativeAge = formatRelativeDays(job.postedAt, referenceTimestamp);
  const track = getJobTrack(job);
  const geo = getJobGeoArrangement(job);
  const showVisaBadge = hasVisaOrRelocation(job);

  return (
    <motion.article
      className={`job-card ${userState.status === 'skipped' ? 'is-skipped' : ''}`}
      initial={{ opacity: 0, y: motionCfg.slideOffset }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: motionCfg.fast,
        ease: motionTokens.easing.smooth,
      }}
      whileHover={motionCfg.prefersReduced ? undefined : { y: -2 }}
      whileTap={motionCfg.prefersReduced ? undefined : { scale: 0.995 }}
      onClick={() => onSelect(job)}
      tabIndex={0}
      role="button"
      aria-label={`${job.title} at ${job.company}, ${job.match.score}% match`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(job);
        }
      }}
    >
      <div className="job-card-top">
        <div className="job-card-badges">
          <ScoreBadge score={job.match.score} />
          <UserStatusBadge status={userState.status} />
          {userState.pinned && <PinnedBadge />}
          {showVisaBadge && <VisaRelocationBadge />}
        </div>

        <div className="job-card-actions">
          {hasNotes && (
            <span className="pill pill-subtle" title="Personal notes attached">
              <FileText size={11} aria-hidden="true" />
              Note
            </span>
          )}
          <button
            type="button"
            className={`bookmark-btn ${isSaved ? 'is-saved' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(job);
            }}
            aria-label={isSaved ? 'Unsave job' : 'Save job'}
            title={isSaved ? 'Remove from Saved' : 'Save job'}
          >
            <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        </div>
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
        <RoleTrackBadge track={track} />
        <GeoBadge geo={geo} />
        <span className="meta-piece">
          <MapPin size={12} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
          <span>{job.location}</span>
        </span>
        <WorkplaceBadge workplaceType={job.workplaceType} />
        <span className="pill pill-subtle">{job.source}</span>
        <HimalayasAttribution source={job.source} applyUrl={job.applyUrl} stopPropagation />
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
          {job.descriptionTruncated && (
            <span className="pill pill-subtle" title="Description is a concise summary; open listing for full text">
              Summary
            </span>
          )}
        </div>

        <span className="job-card-inspect">
          Inspect <ArrowUpRight size={13} aria-hidden="true" />
        </span>
      </div>
    </motion.article>
  );
}
