import { classifyJobTrack, isExcludedSocRole } from '../lib/jobCategories';
import type {
  GeoArrangement,
  JobMatch,
  JobParsed,
  JobRecord,
  JobsDataset,
  JobsRunSummary,
  RawJobsDataset,
  RoleTrack,
  Seniority,
  WorkplaceType,
} from '../types/jobs';

const VALID_WORKPLACES = new Set<WorkplaceType>(['remote', 'hybrid', 'onsite', 'unspecified']);

const VALID_ROLE_TRACKS = new Set<RoleTrack>([
  'soc-l1',
  'junior-cyber',
  'it-support',
  'networking-noc',
  'grc-infosec',
]);

const VALID_GEO_REGIONS = new Set<GeoArrangement>([
  'arab',
  'international-remote',
  'unspecified',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function normalizeSeniority(value: unknown, title = '', experienceYears = ''): Seniority {
  const raw = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (raw === 'internship' || raw === 'intern' || raw === 'trainee') {
    return 'internship';
  }
  if (raw === 'fresh-grad' || raw === 'fresh-graduate' || raw === 'fresh' || raw === 'graduate') {
    return 'fresh-grad';
  }
  if (raw === 'fresh-junior' || raw === 'junior' || raw === 'entry' || raw === 'entry-level') {
    return 'fresh-junior';
  }

  const combined = `${title} ${experienceYears}`.toLowerCase();
  if (/\b(intern|internship|trainee|summer\s+training)\b/i.test(combined)) {
    return 'internship';
  }
  if (/\b(fresh\s*grad|fresh\s*graduate|recent\s*graduate|new\s*grad)\b/i.test(combined)) {
    return 'fresh-grad';
  }
  if (/\b(junior|jr\.?|entry[- ]level|0\s*[-–]\s*[12]\s*years?|tier\s*1|l1)\b/i.test(combined)) {
    return 'fresh-junior';
  }

  return 'unspecified';
}

function normalizeWorkplace(value: unknown): WorkplaceType {
  if (typeof value === 'string' && VALID_WORKPLACES.has(value as WorkplaceType)) {
    return value as WorkplaceType;
  }
  return 'unspecified';
}

function normalizeRoleTrack(value: unknown): RoleTrack | undefined {
  if (typeof value === 'string' && VALID_ROLE_TRACKS.has(value as RoleTrack)) {
    return value as RoleTrack;
  }
  return undefined;
}

function normalizeGeoRegion(value: unknown): GeoArrangement | undefined {
  if (typeof value === 'string' && VALID_GEO_REGIONS.has(value as GeoArrangement)) {
    return value as GeoArrangement;
  }
  return undefined;
}

function normalizeScore(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function normalizeSafeUrl(value: unknown): string | null {
  const raw = asString(value);
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeJobRecord(raw: unknown): JobRecord | null {
  if (!isRecord(raw)) return null;

  const id = asString(raw.id);
  const title = asString(raw.title);
  const company = asString(raw.company);
  const applyUrl = normalizeSafeUrl(raw.applyUrl);

  if (!id || !title || !company || !applyUrl) {
    return null;
  }

  const location = asString(raw.location, 'Location not specified');
  const workplaceType = normalizeWorkplace(raw.workplaceType);
  const rawSeniority = asString(raw.seniority);
  const experienceYears = asString(raw.experienceYears, 'Not stated');
  const descriptionFull = asString(raw.descriptionFull, 'No job description text extracted.');

  if (
    isExcludedSocRole({
      title,
      seniority: rawSeniority,
      experienceYears,
      location,
      workplaceType,
      descriptionFull,
    })
  ) {
    return null;
  }

  const rawMatch = isRecord(raw.match) ? raw.match : {};
  const match: JobMatch = {
    score: normalizeScore(rawMatch.score),
    matchedSkills: asStringArray(rawMatch.matchedSkills),
    missingSkills: asStringArray(rawMatch.missingSkills),
    rationale: asString(rawMatch.rationale, 'No scoring rationale provided.'),
    cvSuggestions: asStringArray(rawMatch.cvSuggestions),
    coverLetterDraft: asString(rawMatch.coverLetterDraft, ''),
  };

  const rawParsed = isRecord(raw.parsed) ? raw.parsed : {};
  const parsed: JobParsed = {
    responsibilities: asStringArray(rawParsed.responsibilities),
    requirements: asStringArray(rawParsed.requirements),
    techStack: asStringArray(rawParsed.techStack),
  };

  const roleTrack = classifyJobTrack({
    title,
    summary: descriptionFull,
    techStack: [...parsed.techStack, ...match.matchedSkills],
    declared: normalizeRoleTrack(raw.roleTrack),
  });

  const geoRegion = normalizeGeoRegion(raw.geoRegion);
  const visaRelocation = raw.visaRelocation === true ? true : undefined;

  return {
    id,
    title,
    company,
    location,
    workplaceType,
    seniority: normalizeSeniority(rawSeniority, title, experienceYears),
    experienceYears,
    salary: asString(raw.salary, 'Not disclosed'),
    postedAt: asString(raw.postedAt, ''),
    fetchedAt: asString(raw.fetchedAt, ''),
    source: asString(raw.source, 'Unknown'),
    applyUrl,
    descriptionFull,
    descriptionTruncated: Boolean(raw.descriptionTruncated),
    match,
    parsed,
    roleTrack,
    ...(geoRegion ? { geoRegion } : {}),
    ...(visaRelocation ? { visaRelocation } : {}),
    origin: raw.origin === 'raw' ? 'raw' : 'verified',
  };
}

function parseRunSummary(raw: unknown, validCount: number): JobsRunSummary {
  if (!isRecord(raw)) {
    return {
      totalJobs: validCount,
      newAddedToday: 0,
      sourcesChecked: [],
    };
  }
  const totalJobs =
    typeof raw.totalJobs === 'number' && Number.isFinite(raw.totalJobs)
      ? raw.totalJobs
      : validCount;
  const newAddedToday =
    typeof raw.newAddedToday === 'number' && Number.isFinite(raw.newAddedToday)
      ? raw.newAddedToday
      : 0;
  const notes = asString(raw.notes);

  return {
    totalJobs,
    newAddedToday,
    sourcesChecked: asStringArray(raw.sourcesChecked),
    ...(notes ? { notes } : {}),
  };
}

export async function fetchJobsDataset(signal?: AbortSignal): Promise<JobsDataset> {
  const response = await fetch('./data/jobs.json', {
    signal,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Unable to load jobs dataset (HTTP ${response.status}).`);
  }

  const raw: unknown = await response.json();
  if (!isRecord(raw)) {
    throw new Error('Malformed jobs.json: expected a JSON object.');
  }

  const rawJobs = Array.isArray(raw.jobs) ? raw.jobs : [];
  const jobs: JobRecord[] = [];
  let skippedCount = 0;

  for (const item of rawJobs) {
    const parsed = normalizeJobRecord(item);
    if (parsed) {
      jobs.push(parsed);
    } else {
      skippedCount += 1;
    }
  }

  return {
    lastUpdated: asString(raw.lastUpdated),
    runSummary: parseRunSummary(raw.runSummary, jobs.length),
    jobs,
    skippedCount,
  };
}

function emptyRawJobsDataset(): RawJobsDataset {
  return {
    lastUpdated: '',
    sweepId: '',
    totalCount: 0,
    jobs: [],
    skippedCount: 0,
  };
}

function parseRawJobRecord(raw: unknown): JobRecord | null {
  if (!isRecord(raw)) return null;

  const techStack = asStringArray(raw.tech_stack);

  return normalizeJobRecord({
    id: asString(raw.id),
    title: asString(raw.title),
    company: asString(raw.company),
    location: asString(raw.location, 'Location not specified'),
    workplaceType: asString(raw.workplace_type, 'unspecified'),
    seniority: asString(raw.seniority, 'unspecified'),
    experienceYears: asString(raw.experience_years, 'Not stated'),
    salary: 'Not disclosed',
    postedAt: asString(raw.posted_at, ''),
    fetchedAt: asString(raw.discovered_at, ''),
    source: asString(raw.source, 'Unknown'),
    applyUrl: asString(raw.url),
    descriptionFull: asString(raw.summary, 'No job description text extracted.'),
    descriptionTruncated: true,
    match: {
      score: raw.match_score,
      matchedSkills: [],
      missingSkills: [],
      rationale:
        'Unverified discovery summary. This role has not been fully scored against the verified job description yet.',
      cvSuggestions: [],
      coverLetterDraft: '',
    },
    parsed: {
      responsibilities: [],
      requirements: [],
      techStack,
    },
    roleTrack: normalizeRoleTrack(raw.role_track),
    geoRegion: normalizeGeoRegion(raw.geo_region),
    visaRelocation: raw.visa_relocation === true ? true : undefined,
    origin: 'raw',
  });
}

export async function fetchRawJobsDataset(signal?: AbortSignal): Promise<RawJobsDataset> {
  const response = await fetch('./data/raw-jobs.json', {
    signal,
    cache: 'no-store',
  });

  if (response.status === 404) {
    return emptyRawJobsDataset();
  }

  if (!response.ok) {
    throw new Error(`Unable to load raw jobs dataset (HTTP ${response.status}).`);
  }

  const raw: unknown = await response.json();
  if (!isRecord(raw)) {
    throw new Error('Malformed raw-jobs.json: expected a JSON object.');
  }

  const rawJobs = Array.isArray(raw.jobs) ? raw.jobs : [];
  const jobs: JobRecord[] = [];
  let skippedCount = 0;

  for (const item of rawJobs) {
    const parsed = parseRawJobRecord(item);
    if (parsed) {
      jobs.push(parsed);
    } else {
      skippedCount += 1;
    }
  }

  const totalCount =
    typeof raw.total_count === 'number' && Number.isFinite(raw.total_count)
      ? Math.max(0, Math.round(raw.total_count))
      : jobs.length;

  return {
    lastUpdated: asString(raw.updated_at),
    sweepId: asString(raw.sweep_id),
    totalCount,
    jobs,
    skippedCount,
  };
}
