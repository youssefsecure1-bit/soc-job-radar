import { Bookmark, ExternalLink, Globe, MapPin, Pin, Plane, Shield, Sparkles } from 'lucide-react';
import {
  formatUserStatusLabel,
  formatWorkplaceLabel,
  getCrawlStatusMeta,
  getScoreTone,
  type SemanticTone,
} from '../../lib/formatters';
import { getGeoArrangementLabel, getJobTrackLabel } from '../../lib/jobCategories';
import type { CrawlMethod, CrawlStatus } from '../../types/crawlLog';
import type { GeoArrangement, RoleTrack, UserJobStatus, WorkplaceType } from '../../types/jobs';

export function ScoreBadge({ score }: { score: number }) {
  const tone: SemanticTone = getScoreTone(score);
  return (
    <span className={`pill pill-score tone-${tone} mono`} title={`Profile match score: ${score}%`}>
      <span className="pill-dot" aria-hidden="true" />
      {score}% MATCH
    </span>
  );
}

export function CrawlStatusBadge({ status }: { status: CrawlStatus }) {
  const { label, tone } = getCrawlStatusMeta(status);
  return (
    <span className={`pill pill-status tone-${tone}`}>
      <span className="pill-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export function UserStatusBadge({ status }: { status: UserJobStatus }) {
  return (
    <span className={`pill pill-user user-status-${status}`}>
      {status === 'saved' && <Bookmark size={11} aria-hidden="true" />}
      {status === 'applied' && <Sparkles size={11} aria-hidden="true" />}
      {formatUserStatusLabel(status)}
    </span>
  );
}

export function PinnedBadge() {
  return (
    <span className="pill pill-pinned" title="Pinned to your permanent radar">
      <Pin size={11} aria-hidden="true" />
      Pinned
    </span>
  );
}

export function WorkplaceBadge({ workplaceType }: { workplaceType: WorkplaceType }) {
  const label = formatWorkplaceLabel(workplaceType);
  return <span className={`pill pill-subtle workplace-${workplaceType}`}>{label}</span>;
}

export function RoleTrackBadge({ track }: { track: RoleTrack }) {
  return (
    <span className={`pill pill-track track-${track}`} title="Cybersecurity / IT Role Track">
      <Shield size={11} aria-hidden="true" />
      {getJobTrackLabel(track)}
    </span>
  );
}

export function GeoBadge({ geo }: { geo: GeoArrangement }) {
  if (geo === 'unspecified') return null;
  const label = getGeoArrangementLabel(geo);
  return (
    <span
      className={`pill ${geo === 'international-remote' ? 'pill-geo-remote' : 'pill-geo-arab'}`}
      title={
        geo === 'arab'
          ? 'Arab region role (relocation / on-site / hybrid / remote)'
          : '100% remote role eligible from Egypt'
      }
    >
      {geo === 'international-remote' ? (
        <Globe size={11} aria-hidden="true" />
      ) : (
        <MapPin size={11} aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

export function VisaRelocationBadge() {
  return (
    <span
      className="pill pill-visa"
      title="Listing explicitly mentions visa sponsorship or relocation support"
    >
      <Plane size={11} aria-hidden="true" />
      Visa / Relocation
    </span>
  );
}

export function MethodBadge({ method }: { method: CrawlMethod }) {
  return <span className="pill pill-method mono">{method.toUpperCase()}</span>;
}

export function HimalayasAttribution({
  source,
  applyUrl,
  stopPropagation = false,
}: {
  source: string;
  applyUrl: string;
  stopPropagation?: boolean;
}) {
  if (source !== 'Himalayas') return null;

  const targetHref = applyUrl.includes('himalayas.app') ? applyUrl : 'https://himalayas.app/jobs';

  return (
    <a
      href={targetHref}
      target="_blank"
      rel="noopener noreferrer"
      className="himalayas-attribution"
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
      }}
      title="Required Himalayas Public API attribution link"
    >
      <span>via Himalayas</span>
      <ExternalLink size={11} aria-hidden="true" />
    </a>
  );
}
