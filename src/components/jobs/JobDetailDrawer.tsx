import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  copyToClipboard,
  formatCairoTimestamp,
  formatPostedDate,
  formatSeniorityLabel,
  formatUserStatusLabel,
} from '../../lib/formatters';
import {
  getJobGeoArrangement,
  getJobTrack,
  hasVisaOrRelocation,
} from '../../lib/jobCategories';
import { motionTokens, useMotionConfig } from '../../lib/motionTokens';
import type { JobRecord, JobUserEntry, UserJobStatus } from '../../types/jobs';
import {
  GeoBadge,
  HimalayasAttribution,
  RoleTrackBadge,
  ScoreBadge,
  VisaRelocationBadge,
  WorkplaceBadge,
} from '../ui/Badges';

interface JobDetailDrawerProps {
  job: JobRecord;
  userState: JobUserEntry;
  onClose: () => void;
  onSetStatus: (job: JobRecord, status: UserJobStatus) => void;
  onSetNotes: (jobId: string, notes: string) => void;
}

const STATUS_OPTIONS: UserJobStatus[] = [
  'new',
  'saved',
  'applied',
  'interview',
  'rejected',
  'skipped',
];

function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

function useFocusTrap(ref: React.RefObject<HTMLDivElement | null>, active: boolean) {
  useEffect(() => {
    if (!active || !ref.current) return;
    const container = ref.current;
    const previousFocus = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );

    const initialFocusable = getFocusable();
    initialFocusable[0]?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }

    container.addEventListener('keydown', handleKeyDown);
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [active, ref]);
}

export function JobDetailDrawer({
  job,
  userState,
  onClose,
  onSetStatus,
  onSetNotes,
}: JobDetailDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const motionCfg = useMotionConfig();
  const [copiedCover, setCopiedCover] = useState(false);
  const track = getJobTrack(job);
  const geo = getJobGeoArrangement(job);
  const showVisaBadge = hasVisaOrRelocation(job);

  useScrollLock(true);
  useFocusTrap(panelRef, true);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function handleCopyCoverLetter() {
    if (!job.match.coverLetterDraft) return;
    const ok = await copyToClipboard(job.match.coverLetterDraft);
    if (ok) {
      setCopiedCover(true);
      window.setTimeout(() => setCopiedCover(false), 1800);
    }
  }

  return (
    <motion.div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-job-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: motionCfg.fast, ease: motionTokens.easing.sharp }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={panelRef}
        className="drawer-panel"
        initial={{ opacity: 0, x: motionCfg.drawerOffset }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: motionCfg.drawerOffset }}
        transition={{ duration: motionCfg.normal, ease: motionTokens.easing.smooth }}
      >
        <div className="drawer-header">
          <div className="drawer-header-top">
            <div>
              <h2 id="drawer-job-title" className="drawer-title">
                {job.title}
              </h2>
              <div className="drawer-company-meta">
                <strong style={{ color: 'var(--text-primary)' }}>{job.company}</strong>
                <span>·</span>
                <span className="meta-piece">
                  <MapPin size={13} aria-hidden="true" />
                  {job.location}
                </span>
                <WorkplaceBadge workplaceType={job.workplaceType} />
                <RoleTrackBadge track={track} />
                <GeoBadge geo={geo} />
                {showVisaBadge && <VisaRelocationBadge />}
                <span className="pill pill-subtle">{job.source}</span>
                <HimalayasAttribution source={job.source} applyUrl={job.applyUrl} />
              </div>
            </div>

            <button
              type="button"
              className="btn-icon"
              onClick={onClose}
              aria-label="Close job detail drawer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="drawer-actions-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <ScoreBadge score={job.match.score} />
              <div className="status-button-group" role="group" aria-label="Track application status">
                {STATUS_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`status-btn status-${status} ${
                      userState.status === status ? 'is-active' : ''
                    }`}
                    onClick={() => onSetStatus(job, status)}
                  >
                    {formatUserStatusLabel(status)}
                  </button>
                ))}
              </div>
            </div>

            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <span>Apply on {job.source}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="drawer-body">
          {job.origin === 'raw' ? (
            <div className="notice-banner" role="note">
              <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <span>
                  <strong>Unverified discovery summary:</strong> This role comes from the raw discovery
                  stream. It has not been fully verified or scored against the complete listing. Open
                  the original post to confirm requirements and application instructions.
                </span>
              </div>
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="notice-banner-link"
              >
                View full post →
              </a>
            </div>
          ) : (
            job.descriptionTruncated && (
              <div className="notice-banner" role="note">
                <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                  <AlertTriangle
                    size={15}
                    style={{ flexShrink: 0, marginTop: 2 }}
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Description truncated:</strong> Only a condensed summary was captured for
                    this listing. Open the original post to verify complete terms and application
                    instructions.
                  </span>
                </div>
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="notice-banner-link"
                >
                  View full post →
                </a>
              </div>
            )
          )}

          <div className="facts-grid">
            <div className="fact-cell">
              <span className="fact-label">Seniority &amp; Experience</span>
              <span className="fact-value">
                {formatSeniorityLabel(job.seniority)} · <span className="mono">{job.experienceYears}</span>
              </span>
            </div>
            <div className="fact-cell">
              <span className="fact-label">Compensation</span>
              <span className="fact-value">{job.salary || 'Not disclosed'}</span>
            </div>
            <div className="fact-cell">
              <span className="fact-label">Posted Date</span>
              <span className="fact-value mono">{formatPostedDate(job.postedAt)}</span>
            </div>
            <div className="fact-cell">
              <span className="fact-label">Fetched by Radar</span>
              <span className="fact-value mono">
                {job.fetchedAt ? formatCairoTimestamp(job.fetchedAt) : '—'}
              </span>
            </div>
          </div>

          {job.origin === 'verified' && (
            <section className="drawer-section">
              <h3 className="drawer-section-title">Match Rationale &amp; Skills Breakdown</h3>
              <p className="description-text" style={{ color: 'var(--text-primary)' }}>
                {job.match.rationale}
              </p>

              <div className="skills-columns">
                <div>
                  <p className="skill-group-label">
                    Matched Skills ({job.match.matchedSkills.length})
                  </p>
                  <div className="chips-wrap">
                    {job.match.matchedSkills.length > 0 ? (
                      job.match.matchedSkills.map((skill) => (
                        <span key={skill} className="pill user-status-applied mono">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="pill pill-subtle">None recorded</span>
                    )}
                  </div>
                </div>

                <div>
                  <p className="skill-group-label">
                    Missing / Gap Skills ({job.match.missingSkills.length})
                  </p>
                  <div className="chips-wrap">
                    {job.match.missingSkills.length > 0 ? (
                      job.match.missingSkills.map((skill) => (
                        <span key={skill} className="pill tone-warn mono">
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="pill user-status-applied">No major gaps flagged</span>
                    )}
                  </div>
                </div>
              </div>

              {job.match.cvSuggestions.length > 0 && (
                <div>
                  <p className="skill-group-label">CV &amp; Application Tips</p>
                  <ul className="clean-list">
                    {job.match.cvSuggestions.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <section className="drawer-section">
            <h3 className="drawer-section-title">
              {job.origin === 'raw'
                ? 'Unverified Discovery Summary'
                : 'Role Details & Tech Stack'}
            </h3>
            <p className="description-text">{job.descriptionFull}</p>

            {job.parsed.techStack.length > 0 && (
              <div>
                <p className="skill-group-label">Extracted Tech Stack</p>
                <div className="chips-wrap">
                  {job.parsed.techStack.map((tech) => (
                    <span key={tech} className="tech-tag">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {job.parsed.responsibilities.length > 0 && (
              <div>
                <p className="skill-group-label">Responsibilities</p>
                <ul className="clean-list">
                  {job.parsed.responsibilities.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {job.parsed.requirements.length > 0 && (
              <div>
                <p className="skill-group-label">Requirements</p>
                <ul className="clean-list">
                  {job.parsed.requirements.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {job.match.coverLetterDraft && (
            <section className="drawer-section">
              <div className="drawer-section-header">
                <h3 className="drawer-section-title">Tailored Cover Letter Draft</h3>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleCopyCoverLetter}
                >
                  {copiedCover ? (
                    <>
                      <Check size={13} style={{ color: 'var(--status-applied-text)' }} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      Copy Draft
                    </>
                  )}
                </button>
              </div>
              <div className="cover-letter-box">{job.match.coverLetterDraft}</div>
            </section>
          )}

          <section className="drawer-section">
            <div className="drawer-section-header">
              <label htmlFor="personal-job-notes" className="drawer-section-title">
                Personal Application Notes
              </label>
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Saved in browser localStorage
              </span>
            </div>
            <textarea
              id="personal-job-notes"
              className="textarea-control notes-textarea"
              placeholder="Recruiter email, referral contact, follow-up date, interview prep notes..."
              value={userState.notes}
              onChange={(e) => onSetNotes(job.id, e.target.value)}
            />
          </section>
        </div>
      </motion.div>
    </motion.div>
  );
}
