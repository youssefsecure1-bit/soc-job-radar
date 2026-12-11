import type {
  GeoArrangement,
  JobRecord,
  RoleTrack,
  SiemSkillId,
  WorkplaceType,
} from '../types/jobs';

export const ROLE_TRACK_OPTIONS: ReadonlyArray<{ id: RoleTrack; label: string }> = [
  { id: 'soc-l1', label: 'SOC Analyst L1' },
  { id: 'junior-cyber', label: 'Other Junior Cybersecurity' },
  { id: 'it-support', label: 'IT Support & Help Desk' },
  { id: 'networking-noc', label: 'Networking & NOC / SysAdmin' },
  { id: 'grc-infosec', label: 'GRC & InfoSec' },
];

export const GEO_ARRANGEMENT_OPTIONS: ReadonlyArray<{
  id: 'all' | 'arab' | 'international-remote';
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'arab', label: 'Arab Countries (Relocation / On-site / Hybrid / Remote)' },
  { id: 'international-remote', label: 'International Remote (From Egypt ONLY)' },
];

export const SIEM_SKILL_OPTIONS: ReadonlyArray<{ id: SiemSkillId; label: string }> = [
  { id: 'splunk', label: 'Splunk' },
  { id: 'qradar', label: 'IBM QRadar' },
  { id: 'wazuh', label: 'Wazuh' },
  { id: 'sentinel', label: 'Microsoft Sentinel' },
  { id: 'elastic', label: 'Elastic SIEM' },
  { id: 'linux-windows', label: 'Linux / Windows' },
  { id: 'networking-firewalls', label: 'Networking / Firewalls' },
  { id: 'grc-iso27001', label: 'GRC / ISO 27001' },
];

const EXCLUDED_ROLE_TITLE_RE =
  /\b(soc\s*(tier|level)?\s*[23]|tier\s*[23]|level\s*[23]|t[23]|l[23]|senior|sr\.?|lead|team\s*lead|tech\s*lead|manager|head\s+of|director|principal|staff|architect|ciso|vp)\b/i;

const EXCLUDED_SENIORITY_RE =
  /^(senior|sr|lead|manager|director|principal|staff|mid|mid-level|t2|tier-?2|t3|tier-?3|l2|l3)$/i;

const EXCLUDED_EXPERIENCE_RE = /^\s*([3-9]|1\d)\s*(\+|to|-)/i;

const ARAB_LOCATION_RE =
  /\b(egypt|cairo|giza|alexandria|smart\s*village|maadi|nasr\s*city|new\s*cairo|6th\s+of\s+october|saudi|ksa|riyadh|jeddah|dammam|khobar|dhahran|neom|uae|united\s*arab\s*emirates|dubai|abu\s*dhabi|sharjah|ajman|qatar|doha|kuwait|bahrain|manama|oman|muscat|jordan|amman|lebanon|beirut|iraq|baghdad|erbil|morocco|casablanca|rabat|tunisia|tunis|algeria|algiers|palestine|ramallah|sudan|yemen|libya|syria|mauritania|gcc|mena|middle\s*east)\b/i;

const FOREIGN_ONLY_RESTRICTION_RE =
  /\b(us\s+only|usa\s+only|u\.s\.\s+only|united\s+states\s+only|us\s+citizens?\s+only|uk\s+only|uk\s+residents?\s+only|eu\s+only|europe\s+only|canada\s+only|germany\s+only|france\s+only|australia\s+only|india\s+only|must\s+(reside|be\s+based|live)\s+in\s+(the\s+)?(us|usa|uk|united\s+kingdom|canada|europe|eu|germany|australia|india)|work\s+authorization\s+in\s+(the\s+)?(us|usa|uk|canada|eu)\s+required|no\s+international\s+remote)\b/i;

const SOC_L1_SIGNAL =
  /\b(soc|security\s+operations|tier\s*1|l1\s+soc|t1\s+soc|siem|security\s+monitoring|blue\s+team|incident\s+response|alert\s+triage|threat\s+monitoring|cyber\s*defense\s+analyst)\b/i;

const GRC_SIGNAL =
  /\b(grc|governance|iso\s*27001|iso27001|compliance|it\s+risk|risk\s+analyst|infosec\s+policy|audit|nist|nca\s*ecc|sama\s*csf|data\s+privacy)\b/i;

const IT_SUPPORT_SIGNAL =
  /\b(it\s+support|help\s*desk|service\s*desk|desktop\s+support|technical\s+support|end[- ]user\s+support)\b/i;

const NETWORKING_NOC_SIGNAL =
  /\b(noc|network\s+operations|network\s+engineer|network\s+admin|sysadmin|system\s+administrator|linux\s+admin|windows\s+admin|infrastructure\s+engineer|it\s+administrator)\b/i;

const JUNIOR_CYBER_SIGNAL =
  /\b(cyber\s*security|cybersecurity|infosec|information\s+security|network\s+security|firewall|vulnerability|penetration|appsec|iam|endpoint\s+security|edr)\b/i;

const VISA_RELOCATION_POSITIVE_RE =
  /\b(visa\s+sponsorship|sponsor\s+visa|work\s+visa\s+(provided|sponsored|support|available)|relocation\s+(support|assistance|package|provided|allowance|offered)|iqama\s+(transfer|provided)|visa\s*(&|and)\s*relocation|relocation\s+to\s+(saudi|ksa|uae|dubai|qatar|kuwait|oman|bahrain))\b/i;

const VISA_RELOCATION_NEGATIVE_RE =
  /\b(no\s+visa\s+sponsorship|without\s+visa|not\s+sponsor|cannot\s+sponsor|unable\s+to\s+sponsor|no\s+relocation|without\s+relocation)\b/i;

const SIEM_SKILL_MATCHERS: Record<SiemSkillId, RegExp> = {
  splunk: /\bsplunk\b/i,
  qradar: /\b(ibm\s+)?qradar\b/i,
  wazuh: /\bwazuh\b/i,
  sentinel: /\b(microsoft\s+|azure\s+)?sentinel\b/i,
  elastic: /\b(elastic(\s+siem|\s+security)?|elk(\s+stack)?|kibana|logstash)\b/i,
  'linux-windows': /\b(linux|windows(\s+server)?|active\s+directory|ubuntu|rhel|centos|sysmon|powershell|vmware)\b/i,
  'networking-firewalls':
    /\b(firewall|fortigate|fortinet|palo\s*alto|pfsense|cisco|ccna|tcp\/ip|dns|dhcp|vpn|routing|switching|wireshark|ids|ips|snort|suricata|network\s+security)\b/i,
  'grc-iso27001':
    /\b(grc|iso\s*27001|iso27001|nist|compliance|risk\s+assessment|it\s+audit|governance|nca|ecc|gdpr)\b/i,
};

export interface SocExclusionInput {
  title?: string;
  seniority?: string;
  experienceYears?: string;
  location?: string;
  workplaceType?: string;
  descriptionFull?: string;
}

/**
 * Enforces hard candidate guardrails:
 * - Strictly excludes SOC Tier 2/3, T2/T3, Senior, Lead, and Manager roles.
 * - Excludes 3+ years minimum experience requirements.
 * - Excludes non-Arab on-site/hybrid roles or remote roles explicitly closed to Egypt.
 */
export function isExcludedSocRole(input: SocExclusionInput): boolean {
  const title = input.title ?? '';
  const seniority = (input.seniority ?? '').trim();
  const experienceYears = (input.experienceYears ?? '').trim();

  if (EXCLUDED_ROLE_TITLE_RE.test(title)) {
    return true;
  }

  if (seniority && EXCLUDED_SENIORITY_RE.test(seniority)) {
    return true;
  }

  if (experienceYears && EXCLUDED_EXPERIENCE_RE.test(experienceYears)) {
    return true;
  }

  const location = input.location ?? '';
  const workplaceType = (input.workplaceType ?? 'unspecified') as WorkplaceType;
  const description = input.descriptionFull ?? '';

  if (
    location &&
    !/^(location\s+not\s+specified|unspecified|unknown)$/i.test(location.trim()) &&
    !ARAB_LOCATION_RE.test(location)
  ) {
    if (workplaceType === 'onsite' || workplaceType === 'hybrid') {
      return true;
    }
    if (FOREIGN_ONLY_RESTRICTION_RE.test(`${location} ${description}`)) {
      return true;
    }
  }

  return false;
}

export interface TrackClassificationInput {
  title?: string;
  summary?: string;
  techStack?: string[];
  declared?: RoleTrack;
}

export function classifyJobTrack(input: TrackClassificationInput): RoleTrack {
  if (input.declared) return input.declared;

  const title = input.title ?? '';
  const summary = input.summary ?? '';
  const techStack = input.techStack ?? [];
  const titleAndSummary = `${title} ${summary}`;
  const fullText = [title, summary, ...techStack].join(' ');

  if (SOC_L1_SIGNAL.test(title) || SOC_L1_SIGNAL.test(fullText)) {
    return 'soc-l1';
  }
  if (GRC_SIGNAL.test(title) || GRC_SIGNAL.test(titleAndSummary)) {
    return 'grc-infosec';
  }
  if (IT_SUPPORT_SIGNAL.test(title) || IT_SUPPORT_SIGNAL.test(titleAndSummary)) {
    return 'it-support';
  }
  if (NETWORKING_NOC_SIGNAL.test(title) || NETWORKING_NOC_SIGNAL.test(titleAndSummary)) {
    return 'networking-noc';
  }
  if (JUNIOR_CYBER_SIGNAL.test(title) || JUNIOR_CYBER_SIGNAL.test(fullText)) {
    return 'junior-cyber';
  }

  return 'junior-cyber';
}

export function getJobTrack(job: JobRecord): RoleTrack {
  return classifyJobTrack({
    title: job.title,
    summary: job.descriptionFull,
    techStack: [...job.parsed.techStack, ...job.match.matchedSkills],
    declared: job.roleTrack,
  });
}

export function getJobTrackLabel(track: RoleTrack): string {
  switch (track) {
    case 'soc-l1':
      return 'SOC Analyst L1';
    case 'junior-cyber':
      return 'Other Junior Cybersecurity';
    case 'it-support':
      return 'IT Support & Help Desk';
    case 'networking-noc':
      return 'Networking & NOC / SysAdmin';
    case 'grc-infosec':
      return 'GRC & InfoSec';
  }
}

export function getJobGeoArrangement(job: Pick<JobRecord, 'location' | 'workplaceType' | 'descriptionFull' | 'geoRegion'>): GeoArrangement {
  if (job.geoRegion) return job.geoRegion;

  const location = (job.location ?? '').trim();
  if (ARAB_LOCATION_RE.test(location)) {
    return 'arab';
  }

  if (
    job.workplaceType === 'remote' &&
    !FOREIGN_ONLY_RESTRICTION_RE.test(`${location} ${job.descriptionFull ?? ''}`)
  ) {
    return 'international-remote';
  }

  if (/\b(worldwide|global|remote|emea|anywhere)\b/i.test(location)) {
    return 'international-remote';
  }

  return 'unspecified';
}

export function getGeoArrangementLabel(geo: GeoArrangement): string {
  switch (geo) {
    case 'arab':
      return 'Arab Region';
    case 'international-remote':
      return 'Remote • From Egypt';
    case 'unspecified':
      return 'Region Unspecified';
  }
}

/**
 * Surfaces Visa / Relocation badge ONLY when an Arab-country listing explicitly
 * confirms visa sponsorship or relocation support. Never assumes if unstated.
 */
export function hasVisaOrRelocation(job: JobRecord): boolean {
  const geo = getJobGeoArrangement(job);
  if (geo !== 'arab') return false;

  const corpus = [
    job.location,
    job.salary,
    job.descriptionFull,
    ...job.parsed.requirements,
    ...job.parsed.responsibilities,
  ].join(' ');

  if (VISA_RELOCATION_NEGATIVE_RE.test(corpus)) {
    return false;
  }

  if (job.visaRelocation === true) {
    return true;
  }

  return VISA_RELOCATION_POSITIVE_RE.test(corpus);
}

export function matchesSiemSkill(job: JobRecord, skillId: SiemSkillId): boolean {
  const regex = SIEM_SKILL_MATCHERS[skillId];
  const haystack = [
    job.title,
    job.descriptionFull,
    ...job.parsed.techStack,
    ...job.parsed.requirements,
    ...job.parsed.responsibilities,
    ...job.match.matchedSkills,
    ...job.match.missingSkills,
  ].join(' ');

  return regex.test(haystack);
}
