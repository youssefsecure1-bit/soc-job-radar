export type Seniority = 'internship' | 'fresh-grad' | 'fresh-junior' | 'unspecified';

export type WorkplaceType = 'remote' | 'hybrid' | 'onsite' | 'unspecified';

export type UserJobStatus =
  | 'new'
  | 'saved'
  | 'applied'
  | 'interview'
  | 'rejected'
  | 'skipped';

export type RoleTrack =
  | 'soc-l1'
  | 'junior-cyber'
  | 'it-support'
  | 'networking-noc'
  | 'grc-infosec';

export type GeoArrangement = 'arab' | 'international-remote' | 'unspecified';

export type SiemSkillId =
  | 'splunk'
  | 'qradar'
  | 'wazuh'
  | 'sentinel'
  | 'elastic'
  | 'linux-windows'
  | 'networking-firewalls'
  | 'grc-iso27001';

export type JobOrigin = 'verified' | 'raw';

export interface JobMatch {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  rationale: string;
  cvSuggestions: string[];
  coverLetterDraft: string;
}

export interface JobParsed {
  responsibilities: string[];
  requirements: string[];
  techStack: string[];
}

export interface JobRecord {
  id: string;
  title: string;
  company: string;
  location: string;
  workplaceType: WorkplaceType;
  seniority: Seniority;
  experienceYears: string;
  salary: string;
  postedAt: string;
  fetchedAt: string;
  source: string;
  applyUrl: string;
  descriptionFull: string;
  descriptionTruncated: boolean;
  match: JobMatch;
  parsed: JobParsed;
  roleTrack?: RoleTrack;
  geoRegion?: GeoArrangement;
  visaRelocation?: boolean;
  origin: JobOrigin;
}

export interface RawJobRecord {
  id: string;
  title: string;
  company: string;
  location?: string;
  workplace_type?: string;
  seniority?: string;
  experience_years?: string;
  source?: string;
  url: string;
  posted_at?: string;
  discovered_at?: string;
  tech_stack?: string[];
  summary?: string;
  match_score?: number;
  role_track?: string;
  geo_region?: string;
  visa_relocation?: boolean;
}

export interface RawJobsDataset {
  lastUpdated: string;
  sweepId: string;
  totalCount: number;
  jobs: JobRecord[];
  skippedCount: number;
}

export interface JobsRunSummary {
  totalJobs: number;
  newAddedToday: number;
  sourcesChecked: string[];
  notes?: string;
}

export interface JobsDataset {
  lastUpdated: string;
  runSummary: JobsRunSummary;
  jobs: JobRecord[];
  skippedCount: number;
}

export interface JobUserEntry {
  status: UserJobStatus;
  notes: string;
  updatedAt: string;
  pinned?: boolean;
}

export type JobUserStateMap = Record<string, JobUserEntry>;

export type TrackedJobSnapshots = Record<string, JobRecord>;
