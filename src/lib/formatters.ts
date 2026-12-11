import type { CrawlStatus } from '../types/crawlLog';
import type { Seniority, UserJobStatus, WorkplaceType } from '../types/jobs';

export type SemanticTone = 'ok' | 'warn' | 'err' | 'neutral';

const CAIRO_TIME_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Cairo',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const CAIRO_SHORT_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Africa/Cairo',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const DATE_ONLY_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function formatCairoTimestamp(iso: string, compact = false): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso || 'Unknown';
  const formatted = (compact ? CAIRO_SHORT_FMT : CAIRO_TIME_FMT).format(new Date(ms));
  return `${formatted} Cairo`;
}

export function formatPostedDate(dateStr: string): string {
  if (!dateStr) return 'Unknown date';
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00Z` : dateStr;
  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return dateStr;
  return DATE_ONLY_FMT.format(new Date(ms));
}

export function formatRelativeDays(dateStr: string, referenceIso?: string): string | null {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T00:00:00Z` : dateStr;
  const targetMs = Date.parse(normalized);
  if (Number.isNaN(targetMs)) return null;
  const refMs = referenceIso ? Date.parse(referenceIso) : Date.now();
  const baseMs = Number.isNaN(refMs) ? Date.now() : refMs;
  const diffDays = Math.floor((baseMs - targetMs) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1d ago';
  return `${diffDays}d ago`;
}

export function getScoreTone(score: number): SemanticTone {
  if (score >= 80) return 'ok';
  if (score >= 60) return 'warn';
  return 'neutral';
}

export function getCrawlStatusMeta(status: CrawlStatus): {
  label: string;
  tone: SemanticTone;
} {
  switch (status) {
    case 'ok':
      return { label: 'OK', tone: 'ok' };
    case 'rate_limited':
      return { label: 'Rate Limited', tone: 'warn' };
    case 'empty':
      return { label: 'Empty', tone: 'warn' };
    case 'blocked':
      return { label: 'Blocked', tone: 'err' };
    case 'error':
      return { label: 'Error', tone: 'err' };
  }
}

export function isCrawlIssueStatus(status: CrawlStatus): boolean {
  return status === 'blocked' || status === 'rate_limited' || status === 'error';
}

export function formatSeniorityLabel(seniority: Seniority): string {
  switch (seniority) {
    case 'internship':
      return 'Intern / Trainee';
    case 'fresh-grad':
      return 'Fresh Graduate';
    case 'fresh-junior':
      return 'Junior (0–2 yrs)';
    case 'unspecified':
      return 'Entry-Level';
  }
}

export function formatWorkplaceLabel(workplace: WorkplaceType): string {
  switch (workplace) {
    case 'remote':
      return 'Remote';
    case 'hybrid':
      return 'Hybrid';
    case 'onsite':
      return 'On-site';
    case 'unspecified':
      return 'Workplace Unspecified';
  }
}

export function formatUserStatusLabel(status: UserJobStatus): string {
  switch (status) {
    case 'new':
      return 'New';
    case 'saved':
      return 'Saved';
    case 'applied':
      return 'Applied';
    case 'interview':
      return 'Interview';
    case 'rejected':
      return 'Rejected';
    case 'skipped':
      return 'Skipped';
  }
}

/**
 * Extracts clickable http(s) URLs from a mixed `urlOrQuery` audit field,
 * ignoring templated API strings containing `{KEY}` placeholders.
 */
export function extractClickableUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s,)]+/g) ?? [];
  const unique = new Set<string>();
  for (const raw of matches) {
    const cleaned = raw.replace(/[),.;]+$/, '');
    if (cleaned.includes('{') || cleaned.includes('}')) continue;
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        unique.add(parsed.toString());
      }
    } catch {
      // Skip invalid URL fragment safely
    }
  }
  return [...unique];
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
