# SOC Job Radar

A zero-backend, static **SOC Analyst L1 & Entry-Level Cybersecurity Job Radar + 5-Day Crawl Audit Dashboard** built with **React 19, TypeScript, and Vite**, hosted on **GitHub Pages**, and fed automatically by an autonomous **Muse** agent via GitHub commits to `data/*.json`.

## Features

- **Strict Entry-Level & SOC L1 Guardrails:** Focused exclusively on `Intern / Trainee`, `Fresh Graduate`, and `Junior / Entry-Level (0–2 yrs)` roles. Automatically excludes `SOC Tier 2 / T2`, `Tier 3 / T3`, `Senior`, `Lead`, `Manager`, and foreign on-site/hybrid postings.
- **Role Track Filters:** `SOC Analyst L1`, `Other Junior Cybersecurity`, `IT Support & Help Desk`, `Networking & NOC / SysAdmin`, and `GRC & InfoSec`.
- **Geography & Work Arrangement Filters:** `Arab Countries (Relocation / On-site / Hybrid / Remote)` vs. `International Remote (From Egypt ONLY)`, plus explicit `Visa / Relocation` badge detection when stated in Arab-region listings.
- **SIEM & Core Skills Filter Pills:** Multi-toggle filtering for `Splunk`, `IBM QRadar`, `Wazuh`, `Microsoft Sentinel`, `Elastic SIEM`, `Linux / Windows`, `Networking / Firewalls`, and `GRC / ISO 27001`.
- **Dual Mode Radar:** Switch between **Muse Filtered** (`data/jobs.json`, match-scored with tailored cover letter drafts) and **All Unfiltered** (`data/raw-jobs.json`, with one-click pinning).
- **Sources & Crawl Log (5-Day Audit):** Inspect every job board/API sweep, HTTP status (`200`, `403`, `429`), and diagnostic notes in `data/crawl-log.json`.
- **Local Persistence & Backups:** Application statuses (`New`, `Saved`, `Applied`, `Interview`, `Rejected`, `Skipped`) and personal notes persist in browser `localStorage` (`soc-job-radar:user-state:v1`) with JSON Export/Import.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev

# 3. Type-check and build production bundle
npm run build
```

## GitHub & Muse Setup

For complete architecture details, JSON schemas, step-by-step GitHub Pages setup, the copy-paste **Muse Master Prompt**, and AI coding agent onboarding rules, read:

- **[docs/SOC_JOB_RADAR_PRD.md](docs/SOC_JOB_RADAR_PRD.md)**
