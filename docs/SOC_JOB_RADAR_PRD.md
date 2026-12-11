# SOC Job Radar — Product Requirements Document, Architecture & Setup Guide

**Version:** 1.0  
**Target Domain:** Entry-Level Cybersecurity & SOC Analyst Tier 1 (L1)  
**Target Markets:** Egypt & Arab Countries (On-site / Hybrid / Remote / Relocation) + International 100% Remote (Eligible from Egypt ONLY)

---

## 1. Overview & System Architecture

**SOC Job Radar** is a zero-backend, zero-cost automated job discovery, match-scoring, and crawl-audit web application built with **React 19 + TypeScript + Vite 6** and hosted on **GitHub Pages**.

Instead of running paid scrapers, serverless functions, or external databases, the architecture separates **autonomous discovery** from **static presentation**:

1. **Muse Autonomous Agent (Data Producer):** Holds the candidate's CV, certifications, and strict SOC L1 search criteria in persistent Space memory. Five times daily, Muse sweeps job boards, public job APIs, and company career portals, filters out senior/Tier-2+ roles, scores each eligible role (`0–100%`), drafts a tailored cover letter, and commits updated JSON files directly to the `main` branch via the GitHub REST API.
2. **GitHub Repository (`soc-job-radar`, `main` branch):** Acts as the single source of truth via three static JSON files in `data/`:
   - `data/jobs.json` — Verified, match-scored, cover-letter-enriched roles (**Muse Filtered** mode).
   - `data/raw-jobs.json` — Broader discovery feed before deep verification (**All Unfiltered** mode).
   - `data/crawl-log.json` — Rolling 5-day telemetry log of every source, URL/query, HTTP status, and diagnostic note (**Sources & Crawl Log** view).
3. **GitHub Actions & GitHub Pages (CI/CD & Hosting):** Every push to `main` (including Muse's automated JSON commits) triggers `.github/workflows/deploy.yml`, which runs `npm ci && npm run build`. During `vite build`, a custom Vite plugin (`staticDataPlugin` in `vite.config.ts`) copies root `data/*.json` into `dist/data/`, and GitHub Pages deploys `dist/`.
4. **Browser Client State (`localStorage`):** User tracking statuses (`new`, `saved`, `applied`, `interview`, `rejected`, `skipped`), personal notes, and pinned raw-job snapshots persist locally under `'soc-job-radar:user-state:v1'` and `'soc-job-radar:tracked-snapshots:v1'` (with JSON Export/Import backup). Automated JSON updates from Muse never overwrite local application progress.

### Data Flow Diagram

```text
[Candidate Profile + CV in Muse Memory]
                 │
                 ▼
[Muse Autonomous Sweeps: 09:00, 12:00, 15:00, 18:00, 21:00 Cairo Time]
  ├── 1. Fetch existing data/jobs.json & data/raw-jobs.json (deduplicate URLs/IDs)
  ├── 2. Sweep LinkedIn, Bayt, GulfTalent, Naukrigulf, Wuzzuf, Forasna, Remote boards, MSSPs, Banks, Telecoms
  ├── 3. Apply Hard Exclusions (NO T2/T3/Senior/Lead/Manager; NO foreign on-site/hybrid)
  ├── 4. Score 0–100%, classify Role Track & Geography, extract SIEM stack, draft cover letter
  ├── 5. Commit updated data/jobs.json & data/raw-jobs.json via GitHub REST API
  └── 6. Append run telemetry to data/crawl-log.json (rolling 5-day retention)
                 │
                 ▼
[GitHub Repo (main)] ──(.github/workflows/deploy.yml)──► [GitHub Pages (/soc-job-radar/)]
                                                                   │
                                                                   ▼
                                                [Vite + React + TS Frontend]
                                                  ├── Jobs Radar (Muse Filtered / All Unfiltered)
                                                  └── Sources & Crawl Log (5-Day Health Audit)
```

---

## 2. Complete File-by-File Directory & Code Map

### Root Configuration & CI/CD

| Path | Purpose & Responsibilities |
| :--- | :--- |
| `package.json` | Defines project metadata (`"name": "soc-job-radar"`), scripts (`dev`, `build`, `preview`), runtime deps (`react`, `react-dom`, `lucide-react`, `motion`), and TypeScript/Vite devDependencies. |
| `package-lock.json` | Deterministic npm dependency lockfile used by `npm ci` in GitHub Actions. |
| `index.html` | HTML5 entry point; loads `Plus Jakarta Sans` + `JetBrains Mono` fonts, SVG radar favicon, sets `<title>SOC Job Radar</title>`, and mounts `/src/main.tsx`. |
| `vite.config.ts` | Sets `base: '/soc-job-radar/'` for GitHub Pages subpath hosting and defines `staticDataPlugin()`, which serves root `data/*.json` during `vite dev`/`vite preview` (handling both `/data/...` and `/soc-job-radar/data/...`) and copies `data/jobs.json`, `data/raw-jobs.json`, and `data/crawl-log.json` into `dist/data/` during `vite build`. |
| `tsconfig.json` | TypeScript project references pointing to `tsconfig.app.json` and `tsconfig.node.json`. |
| `tsconfig.app.json` | Strict TypeScript compiler options (`strict: true`, `noUnusedLocals`, `noUnusedParameters`) for `src/`. |
| `tsconfig.node.json` | Strict TypeScript compiler options for `vite.config.ts` (`@types/node`). |
| `.gitignore` | Excludes `node_modules/`, `dist/`, `*.tsbuildinfo`, `.env*`, local `*.pdf`/`*.tex` files, and editor artifacts. |
| `.github/workflows/deploy.yml` | GitHub Actions workflow (`Deploy SOC Job Radar to GitHub Pages`) triggered on push to `main` or manual `workflow_dispatch`; builds `dist/` and deploys via `actions/configure-pages`, `actions/upload-pages-artifact`, and `actions/deploy-pages`. |
| `README.md` | Quick-start repository guide and link to this document. |
| `docs/SOC_JOB_RADAR_PRD.md` | Complete PRD, schema reference, GitHub/Muse setup guide, and AI agent onboarding manual. |

### Data Contracts (`data/`)

| Path | Purpose |
| :--- | :--- |
| `data/jobs.json` | Curated, verified, match-scored SOC L1 and entry-level cybersecurity job listings (`JobsDataset`). |
| `data/raw-jobs.json` | Unverified discovery stream of candidate roles prior to full description parsing (`RawJobsDataset`). |
| `data/crawl-log.json` | Rolling 5-day source-check telemetry across scheduled and manual Muse runs (`CrawlLogDataset`). |

#### Exact `data/jobs.json` Schema

```json
{
  "lastUpdated": "2026-12-11T18:00:00Z",
  "runSummary": {
    "totalJobs": 1,
    "newAddedToday": 1,
    "sourcesChecked": ["Wuzzuf", "LinkedIn Jobs", "Bayt", "Remotive", "Himalayas"],
    "notes": "Summary of the latest sweep: new roles added, sources skipped or rate-limited."
  },
  "jobs": [
    {
      "id": "wuzzuf-soc-analyst-l1-acme-sec-20261211",
      "title": "Junior SOC Analyst (Tier 1)",
      "company": "Acme Cyber Defense",
      "location": "Cairo, Egypt",
      "workplaceType": "hybrid",
      "seniority": "fresh-junior",
      "experienceYears": "0-2 years",
      "salary": "Not disclosed",
      "postedAt": "2026-12-10",
      "fetchedAt": "2026-12-11T16:00:00Z",
      "source": "Wuzzuf",
      "applyUrl": "https://wuzzuf.net/jobs/p/example-soc-l1",
      "descriptionFull": "Full extracted job description text...",
      "descriptionTruncated": false,
      "roleTrack": "soc-l1",
      "geoRegion": "arab",
      "visaRelocation": false,
      "match": {
        "score": 92,
        "matchedSkills": ["Splunk", "IBM QRadar", "Wazuh", "CEH", "Linux", "Incident Triage"],
        "missingSkills": ["SOAR Playbooks"],
        "rationale": "Direct SOC Tier 1 match with 0-2 years requirement, Splunk/QRadar SIEM monitoring, and Egyptian graduate eligibility.",
        "cvSuggestions": [
          "Highlight hands-on Splunk & Wazuh alert investigation labs and CEH certification."
        ],
        "coverLetterDraft": "Dear Hiring Team at Acme Cyber Defense..."
      },
      "parsed": {
        "responsibilities": [
          "Monitor SIEM alerts (Splunk / QRadar) and perform L1 triage",
          "Escalate confirmed security incidents with initial investigation context"
        ],
        "requirements": [
          "B.Sc. in Computer Science, Cybersecurity, or related field",
          "0-2 years experience; CEH or Security+ preferred"
        ],
        "techStack": ["Splunk", "IBM QRadar", "Wazuh", "Linux", "Windows", "Firewalls"]
      }
    }
  ]
}
```

**Allowed Enum Values (`data/jobs.json`):**
- `workplaceType`: `"remote" | "hybrid" | "onsite" | "unspecified"`
- `seniority`: `"internship" | "fresh-grad" | "fresh-junior" | "unspecified"` *(Note: `"senior"`, `"mid"`, `"lead"`, `"manager"`, `"t2"`, `"t3"` are rejected at runtime)*
- `roleTrack` *(optional; auto-classified if omitted)*: `"soc-l1" | "junior-cyber" | "it-support" | "networking-noc" | "grc-infosec"`
- `geoRegion` *(optional; auto-classified if omitted)*: `"arab" | "international-remote" | "unspecified"`
- `visaRelocation` *(optional boolean)*: set `true` **only** when an Arab-country listing explicitly mentions visa sponsorship or relocation assistance.

#### Exact `data/raw-jobs.json` Schema

```json
{
  "updated_at": "2026-12-11T18:00:00Z",
  "sweep_id": "2026-12-11-1800",
  "total_count": 1,
  "jobs": [
    {
      "id": "linkedin-junior-soc-20261211",
      "title": "SOC Analyst L1",
      "company": "Gulf MSSP",
      "location": "Riyadh, Saudi Arabia",
      "workplace_type": "onsite",
      "seniority": "fresh-junior",
      "experience_years": "0-2 years",
      "source": "LinkedIn Jobs",
      "url": "https://www.linkedin.com/jobs/view/example",
      "posted_at": "2026-12-10",
      "discovered_at": "2026-12-11T16:00:00Z",
      "tech_stack": ["Microsoft Sentinel", "Splunk", "Windows", "Linux"],
      "summary": "Short discovery snippet from search results...",
      "match_score": 85,
      "role_track": "soc-l1",
      "geo_region": "arab",
      "visa_relocation": true
    }
  ]
}
```

#### Exact `data/crawl-log.json` Schema

```json
{
  "lastUpdated": "2026-12-11T18:00:00Z",
  "retentionDays": 5,
  "runs": [
    {
      "runId": "2026-12-11-1800",
      "timestamp": "2026-12-11T16:00:00Z",
      "trigger": "scheduled",
      "window": "last-3-days",
      "totalScanned": 240,
      "newJobsAdded": 3,
      "sourcesChecked": [
        {
          "source": "Wuzzuf",
          "method": "browser",
          "urlOrQuery": "https://wuzzuf.net/search/jobs/?q=soc+analyst",
          "status": "ok",
          "httpStatus": 200,
          "itemsScanned": 40,
          "eligibleFound": 2,
          "notes": "Verified 2 entry-level SOC L1 listings; excluded 3 Senior/T2 posts."
        }
      ]
    }
  ]
}
```

**Allowed Enum Values (`data/crawl-log.json`):**
- `method`: `"api" | "browser" | "search"`
- `status`: `"ok" | "blocked" | "rate_limited" | "empty" | "error"`

### Frontend Application (`src/`)

| Path | Responsibilities & Key Exports / Props |
| :--- | :--- |
| `src/main.tsx` | Mounts `<App />` inside `StrictMode` and imports `global.css` and `components.css`. |
| `src/vite-env.d.ts` | Vite client ambient type declarations. |
| `src/App.tsx` | Root shell managing `activeView` (`'jobs' \| 'audit'`), `radarMode` (`'filtered' \| 'unfiltered'`), parallel fetching of all 3 JSON files, snapshot merging for pinned/tracked raw roles, header telemetry aggregation, and toast notifications. |
| `src/types/jobs.ts` | TypeScript interfaces and union types (`Seniority`, `RoleTrack`, `GeoArrangement`, `SiemSkillId`, `WorkplaceType`, `UserJobStatus`, `JobRecord`, `RawJobRecord`, `JobsDataset`, `RawJobsDataset`, `JobUserEntry`). |
| `src/types/crawlLog.ts` | TypeScript interfaces for crawl telemetry (`CrawlStatus`, `CrawlMethod`, `SourceCheckEntry`, `CrawlRun`, `CrawlLogDataset`, `SourceHealthSummary`). |
| `src/services/jobsService.ts` | `fetchJobsDataset`, `fetchRawJobsDataset`, `normalizeJobRecord`. Validates URLs, normalizes seniority/track/geo, and rejects excluded roles (`T2/T3/Senior/Lead/Manager` and non-Arab on-site/hybrid) via `isExcludedSocRole()`. |
| `src/services/crawlLogService.ts` | `fetchCrawlLogDataset`, `buildSourceHealthMatrix`. Parses `data/crawl-log.json`, sorts runs newest-first, and aggregates 5-day source health diagnostics. |
| `src/hooks/useJobUserState.ts` | `useJobUserState`. Persists job statuses, notes, and pinned snapshots to `localStorage` (`'soc-job-radar:user-state:v1'` and `'soc-job-radar:tracked-snapshots:v1'`), with JSON export/import. |
| `src/lib/jobCategories.ts` | Domain rules engine: `ROLE_TRACK_OPTIONS`, `GEO_ARRANGEMENT_OPTIONS`, `SIEM_SKILL_OPTIONS`, `isExcludedSocRole()`, `classifyJobTrack()`, `getJobTrack()`, `getJobGeoArrangement()`, `hasVisaOrRelocation()`, `matchesSiemSkill()`. |
| `src/lib/jobAge.ts` | `AGE_WINDOW_OPTIONS`, `getJobAgeDays()`, `matchesAgeWindow()` for `All / 7d / 15d / 30d / 45d` age filtering. |
| `src/lib/jobIdentity.ts` | `canonicalizeUrl()`, `isSameJob()` for cross-feed deduplication between `jobs.json` and `raw-jobs.json`. |
| `src/lib/formatters.ts` | Cairo timezone timestamp formatting, relative days, score/status semantic tones, URL extraction, clipboard copy helper. |
| `src/lib/motionTokens.ts` | Shared animation timings (`motionTokens`) and `useMotionConfig()` respecting `prefers-reduced-motion` and low-end hardware. |
| `src/components/layout/TopNav.tsx` | Sticky header with **SOC Job Radar** branding, **Jobs Radar** / **Sources & Crawl Log** navigation tabs, telemetry counters, and refresh trigger. |
| `src/components/ui/Badges.tsx` | Reusable pills: `ScoreBadge`, `UserStatusBadge`, `PinnedBadge`, `WorkplaceBadge`, `RoleTrackBadge`, `GeoBadge`, `VisaRelocationBadge`, `CrawlStatusBadge`, `MethodBadge`, `HimalayasAttribution`. |
| `src/components/jobs/JobsRadarView.tsx` | Main radar view: `Muse Filtered` vs `All Unfiltered` switcher, JSON state Export/Import, level/track/geo/SIEM counts, sorting, card grid, and slide-over drawer trigger. |
| `src/components/jobs/JobFiltersBar.tsx` | Filter panel with Experience Level tabs, Role/Track pills, Geography pills, SIEM & Core Skills multi-toggle pills, Age Window buttons, search box, workplace toggle, Source/Status dropdowns, Min Score slider, and sort toggle. |
| `src/components/jobs/AgeWindowFilter.tsx` | Segmented age-window control (`All`, `7d`, `15d`, `30d`, `45d`). |
| `src/components/jobs/JobCard.tsx` | Verified job card showing match score, user status, conditional `Visa / Relocation` badge, level, role track, geography, workplace, source, top 4 skills, and posted date. |
| `src/components/jobs/RawJobCard.tsx` | Unverified discovery card with **Pin to Radar**, **Inspect**, and **Apply** actions. |
| `src/components/jobs/JobDetailDrawer.tsx` | Accessible slide-over drawer (focus trap, Escape close) displaying full description, match rationale, matched/missing skills, CV tips, copyable cover letter draft, status selector, personal notes, and external Apply CTA. |
| `src/components/audit/CrawlAuditView.tsx` | Audit container rendering `SourceHealthMatrix` and `SweepTimeline`. |
| `src/components/audit/SourceHealthMatrix.tsx` | 5-day KPI summary cards, flagged source diagnostic chips, and clickable Source Health table. |
| `src/components/audit/SweepTimeline.tsx` | Expandable per-run crawl log tables with status/source/keyword filtering and URL copy/open pills. |
| `src/styles/tokens.css` | 60-30-10 design system tokens (`#0b3b2b` Deep Emerald, `#f3ead8` Warm Cream, `#ffd60a` Canary Yellow, typography, shadows). |
| `src/styles/global.css` | Base resets, typography defaults, dot-grid background, scrollbar styling, reduced-motion rules. |
| `src/styles/components.css` | Component styles for header, filter bar, skill pills, job cards, badges, drawer, and audit tables. |

---

## 3. Candidate Profile & Strict Search Specification

### Candidate Background (Muse Profile Baseline)
- **Location & Eligibility:** Based in **Egypt** (Fresh Cybersecurity Graduate, `0–2 years` experience).
- **Certifications & Training:** **CEH (Certified Ethical Hacker)** Certified; hands-on SOC analyst labs; **NTI (National Telecommunication Institute)** cybersecurity/networking training; **Huawei ICT Academy** training.
- **SIEM & Monitoring Stack:** `Splunk`, `IBM QRadar`, `Wazuh`, `Microsoft Sentinel`, `Elastic SIEM`.
- **Systems & Infrastructure:** `Windows` / `Windows Server` / `Active Directory`, `Linux` (Ubuntu/CLI/logs), `VMware`.
- **Networking & Security Controls:** TCP/IP, DNS, HTTP/S, Routing & Switching, Firewalls (FortiGate, pfSense, Palo Alto concepts), IDS/IPS, Wireshark packet analysis.
- **Governance & InfoSec:** GRC fundamentals, ISO 27001, IT Risk & Compliance awareness.

### Hard Search & Validation Rules
1. **Seniority / Level Guardrail (Strict):**
   - **ACCEPT ONLY:** `Fresh Graduate`, `Intern / Trainee`, `Junior / Entry-Level (0–2 years)`, and `SOC Tier 1 / L1`.
   - **STRICTLY EXCLUDE:** `SOC Tier 2 / T2 / L2`, `Tier 3 / T3 / L3`, `Senior`, `Sr.`, `Lead`, `Manager`, `Head of`, `Director`, `Principal`, `Staff`, `Architect`, `CISO`, and roles requiring `3+` years minimum experience.
   - Enforced both in Muse's prompt and at frontend runtime (`isExcludedSocRole` in `src/lib/jobCategories.ts` and `src/services/jobsService.ts`).
2. **Role Tracks Covered:**
   - **Primary:** `SOC Analyst L1` (SOC L1 / Tier 1, Junior SOC, SOC Intern/Trainee, Junior SIEM / Security Monitoring / Blue Team Analyst).
   - **Secondary Entry-Level Cyber & Feeder Roles:**
     - `Other Junior Cybersecurity` (Junior Network Security, Firewall Admin, Junior Vulnerability / Cyber Analyst)
     - `IT Support & Help Desk` (IT Support, Help Desk / Service Desk, Desktop Support)
     - `Networking & NOC / SysAdmin` (Junior Network / NOC Engineer, Linux / Windows Admin)
     - `GRC & InfoSec` (Junior GRC, IT Risk, Compliance, ISO 27001 Analyst)
3. **Geography & Work Arrangement Rules:**
   - **Arab Countries (All Arrangements Accepted):** Egypt, Saudi Arabia (KSA), UAE, Qatar, Kuwait, Bahrain, Oman, Jordan, Lebanon, Iraq, Morocco, Tunisia, Algeria, Palestine, GCC/MENA — `Relocation`, `On-site`, `Hybrid`, and `Remote` are all eligible.
   - **Visa / Relocation Badge:** Surface the `Visa / Relocation` badge **only** when an Arab-country listing explicitly states visa sponsorship or relocation support (never assume if unstated).
   - **International / Foreign Countries (100% Remote Eligible from Egypt ONLY):** US, UK, Canada, Europe, Asia, Worldwide, EMEA — **strictly 100% remote roles that allow working from Egypt**. Never include foreign on-site, foreign hybrid, or remote roles restricted to local work permits/citizens (e.g., "US Only", "UK Residents Only").

---

## 4. Step-by-Step GitHub & GitHub Pages Setup Guide

### 4.1 Initialize Git & Push to GitHub

1. Create a new repository on GitHub named **`soc-job-radar`** (Public or Private; note that GitHub Pages on Private repos requires a Pro/Team/Enterprise plan, whereas Public repos get free GitHub Pages).
2. Open a terminal inside the `soc-job-radar` project folder and run:

```bash
cd soc-job-radar
git init -b main
git add .
git commit -m "Initial commit: SOC Job Radar dashboard"
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/soc-job-radar.git
git push -u origin main
```

### 4.2 Customizing the Repository Name (`vite.config.ts`)

`vite.config.ts` is preconfigured with:
```ts
export default defineConfig({
  base: '/soc-job-radar/',
  plugins: [react(), staticDataPlugin()],
});
```
- If your GitHub repository is named `soc-job-radar`, **no change is needed**.
- If you name your repository something else (e.g., `my-cyber-radar`), update `base` in `vite.config.ts` to `'/my-cyber-radar/'` and update the `configureServer` regex in `vite.config.ts` to match `/my-cyber-radar/data/...`, then commit and push to `main`.

### 4.3 Enable GitHub Pages Deployment

This repository deploys automatically via **GitHub Actions** (`.github/workflows/deploy.yml`), which runs `npm ci`, executes `npm run build` (`tsc -b && vite build`), and publishes `./dist` (including `./dist/data/*.json`).

1. Open your repository on GitHub and go to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions** (do *not* choose "Deploy from a branch", because `src/` must be compiled by Vite into `dist/`).
3. Go to the **Actions** tab, confirm **Deploy SOC Job Radar to GitHub Pages** succeeds, and open your live URL:
   `https://<YOUR_GITHUB_USERNAME>.github.io/soc-job-radar/`

### 4.4 Local Development Commands

```bash
npm install
npm run dev       # Starts Vite dev server at http://localhost:5173/soc-job-radar/
npm run build     # Runs TypeScript check (tsc -b) + production Vite build to dist/
npm run preview   # Previews the built dist/ bundle locally
```

---

## 5. Step-by-Step Muse Setup & Copy-Paste Master Prompt

### 5.1 Create a Fine-Grained GitHub Token for Muse

1. On GitHub, go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Set **Repository access** to **Only select repositories** → pick `<YOUR_GITHUB_USERNAME>/soc-job-radar`.
3. Under **Repository permissions → Contents**, grant **Read and write**.
4. Copy the generated token.

### 5.2 Configure Your Muse Space

1. Sign in to **Muse** and create a new Space named **`SOC Job Radar`**.
2. Connect your GitHub integration/connector using the Fine-Grained PAT so Muse can read and commit to `<YOUR_GITHUB_USERNAME>/soc-job-radar` (`main` branch).
3. Upload your latest **CV (PDF)** into the Space's persistent memory and summarize your key credentials:
   - Fresh Cybersecurity Graduate from Egypt (`0–2 years` experience)
   - **CEH Certified**, hands-on SOC Analyst labs, **NTI** & **Huawei ICT Academy** training
   - Tools: **Splunk, IBM QRadar, Wazuh, Microsoft Sentinel, Elastic SIEM**, Windows, Linux, VMware, Routing/Switching, Firewalls, GRC / ISO 27001
4. Create **5 daily scheduled runs** in Muse (Cairo Time `Africa/Cairo`):
   - `09:00`, `12:00`, `15:00`, `18:00`, and `21:00` Cairo Time.
5. Paste the Master Prompt below as the scheduled task prompt (replacing `<YOUR_GITHUB_USERNAME>/soc-job-radar` with your actual GitHub path).

### 5.3 Ready-to-Copy Muse Master Prompt

```text
You are my autonomous Cybersecurity & SOC Analyst L1 Job Discovery Agent for my repository `<YOUR_GITHUB_USERNAME>/soc-job-radar` (branch: `main`).

=== CANDIDATE PROFILE (FROM MEMORY & CV) ===
- Location: Egypt (open to relocation/on-site/hybrid/remote across Arab countries, and 100% remote from Egypt for international companies).
- Experience: Fresh Cybersecurity Graduate (0–2 years).
- Certifications & Training: CEH Certified, hands-on SOC labs, NTI (National Telecommunication Institute) training, Huawei ICT Academy training.
- Core Technical Stack:
  * SIEM & Blue Team: Splunk, IBM QRadar, Wazuh, Microsoft Sentinel, Elastic SIEM, Log Analysis, Alert Triage, Incident Response.
  * Systems & Infra: Linux, Windows / Active Directory, VMware.
  * Networking & Controls: TCP/IP, DNS, Routing & Switching, Firewalls (FortiGate/pfSense/Palo Alto), IDS/IPS, Wireshark.
  * GRC & InfoSec: ISO 27001, IT Risk, Compliance fundamentals.

=== TARGET ROLE TRACKS ===
1. `soc-l1` (Primary): SOC Analyst L1 / Tier 1, Junior SOC Analyst, SOC Intern / Trainee, Junior SIEM Analyst, Junior Security Monitoring / Blue Team Analyst.
2. `junior-cyber`: Other Junior Cybersecurity (Junior Network Security, Firewall Admin, Junior Cybersecurity / Vulnerability Analyst).
3. `it-support`: IT Support, Help Desk / Service Desk, Desktop Support.
4. `networking-noc`: Junior Network / NOC Engineer, Linux / Windows System Administrator.
5. `grc-infosec`: Junior GRC, IT Risk, Compliance, ISO 27001 Analyst.

=== HARD EXCLUSION RULES (ZERO EXCEPTIONS) ===
- STRICTLY EXCLUDE any role mentioning SOC Tier 2 / T2 / L2, Tier 3 / T3 / L3, Senior, Sr., Lead, Team Lead, Manager, Head of, Director, Principal, Staff, Architect, CISO, or requiring 3+ years minimum experience.
- STRICTLY EXCLUDE foreign (non-Arab) jobs that are on-site, hybrid, or require local work authorization/residency outside Egypt (e.g., "US Only", "UK Residents Only", "EU Work Permit Required").
- International (non-Arab) roles are eligible ONLY if they are 100% remote and open worldwide / EMEA / from Egypt.
- Arab countries (Egypt, Saudi Arabia, UAE, Qatar, Kuwait, Bahrain, Oman, Jordan, Lebanon, Iraq, Morocco, Tunisia, Algeria, Palestine, GCC/MENA) are eligible for Relocation, On-site, Hybrid, and Remote.
- NEVER assume visa sponsorship or relocation support if unstated. Set `visaRelocation: true` ONLY when an Arab-country listing explicitly mentions visa sponsorship or relocation assistance.

=== TARGET PLATFORMS & SOURCES ===
Sweep across:
1. LinkedIn Jobs, Indeed, Glassdoor
2. Arab & Egypt Portals: Wuzzuf, Forasna, Bayt, GulfTalent, Naukrigulf
3. Global Remote Boards: Wellfound, Remote OK, We Work Remotely, Remotive, Himalayas (include attribution link-back), Working Nomads
4. Direct Career Portals: Regional & global MSSPs, banks, fintechs, telecom operators (e.g., Telecom Egypt, Vodafone, Orange, e&, stc, Aramco/Cyberani, Help AG, Cipher, CyberKnight, etc.), and ATS portals (Greenhouse, Lever, Workable, Ashby, SmartRecruiters).

=== WORKFLOW & DEDUPLICATION ===
1. Read `data/jobs.json`, `data/raw-jobs.json`, and `data/crawl-log.json` from `<YOUR_GITHUB_USERNAME>/soc-job-radar` (`main`).
2. Skip any job whose canonical URL or `id` already exists in `data/jobs.json` or `data/raw-jobs.json`.
3. Search listings published in the last 3 days (or last 30 days on the very first run). Open individual job pages to verify the direct `applyUrl`, full requirements, workplace type, and experience level—never invent or guess URLs.
4. Append unverified quick hits to `data/raw-jobs.json` and fully verified, scored (`0–100`), cover-letter-enriched roles to `data/jobs.json`.
5. Keep only valid enum values:
   - `seniority`: `"internship"` | `"fresh-grad"` | `"fresh-junior"` | `"unspecified"`
   - `workplaceType`: `"remote"` | `"hybrid"` | `"onsite"` | `"unspecified"`
   - `roleTrack`: `"soc-l1"` | `"junior-cyber"` | `"it-support"` | `"networking-noc"` | `"grc-infosec"`
   - `geoRegion`: `"arab"` | `"international-remote"` | `"unspecified"`
   - `visaRelocation`: `true` or `false`
6. On EVERY run (even if 0 new jobs are added), append a run entry to `data/crawl-log.json` recording every source checked, `method` (`"api"` | `"browser"` | `"search"`), exact `urlOrQuery`, `status` (`"ok"` | `"blocked"` | `"rate_limited"` | `"empty"` | `"error"`), `httpStatus`, `itemsScanned`, `eligibleFound`, and clear `notes`. Prune runs older than 5 days (`retentionDays: 5`).
7. Commit updated `data/*.json` files to `main` via GitHub REST API.
```

---

## 6. AI Coding Agent Onboarding Instructions

If you use an AI coding assistant (Cursor, Antigravity, Copilot, Claude Code, etc.) to extend this repository in the future, follow these rules:

1. **Preserve JSON Contracts:**
   - Never rename or remove fields in `data/jobs.json`, `data/raw-jobs.json`, or `data/crawl-log.json` without updating both `src/types/*` and `src/services/*` AND updating the Muse prompt.
   - Muse commits directly to `data/*.json`. Keep `src/services/jobsService.ts` and `src/services/crawlLogService.ts` defensively validated so malformed or partial records are gracefully normalized or skipped (`skippedCount`) rather than crashing React.
2. **Adding New Role Tracks or SIEM Skill Pills:**
   - Update `RoleTrack` or `SiemSkillId` in `src/types/jobs.ts`.
   - Register display labels and match regexes in `src/lib/jobCategories.ts` (`ROLE_TRACK_OPTIONS`, `SIEM_SKILL_OPTIONS`, `SIEM_SKILL_MATCHERS`, `classifyJobTrack`).
   - Add initial counter keys in `JobsRadarView.tsx` (`trackCounts`, `skillCounts`) and optional styling in `src/styles/components.css`.
3. **Modifying Guardrails:**
   - All exclusion rules live in one place: `isExcludedSocRole()` inside `src/lib/jobCategories.ts`. It is invoked both during JSON ingestion (`normalizeJobRecord` in `jobsService.ts`) and during UI filtering (`JobsRadarView.tsx`). Edit it in `jobCategories.ts` so both layers stay synchronized.
4. **Design System & Accessibility:**
   - Use existing CSS custom properties in `src/styles/tokens.css` (Deep Emerald `#0b3b2b`, Warm Cream `#f3ead8`, Canary Yellow `#ffd60a`). Avoid introducing arbitrary inline colors or breaking WCAG contrast on cream cards.
5. **Verify Before Pushing:**
   - Always run `npm run build` (`tsc -b && vite build`) locally and confirm `dist/data/*.json` is generated by `staticDataPlugin` before committing to `main`.
