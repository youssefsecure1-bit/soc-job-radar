import { useCallback, useEffect, useState } from 'react';
import { normalizeJobRecord } from '../services/jobsService';
import type {
  JobRecord,
  JobUserEntry,
  JobUserStateMap,
  TrackedJobSnapshots,
  UserJobStatus,
} from '../types/jobs';

const STORAGE_KEY = 'soc-job-radar:user-state:v1';
const SNAPSHOTS_STORAGE_KEY = 'soc-job-radar:tracked-snapshots:v1';

const VALID_USER_STATUSES = new Set<UserJobStatus>([
  'new',
  'saved',
  'applied',
  'interview',
  'rejected',
  'skipped',
]);

const SNAPSHOT_STATUSES = new Set<UserJobStatus>(['saved', 'applied', 'interview', 'rejected']);

interface BackupPayload {
  version: number;
  exportedAt: string;
  entries: JobUserStateMap;
  trackedJobSnapshots: TrackedJobSnapshots;
}

export interface ExportBackupResult {
  entryCount: number;
  snapshotCount: number;
}

export interface ImportBackupResult {
  importedCount: number;
  importedSnapshotCount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeStateMap(raw: unknown): JobUserStateMap {
  if (!isRecord(raw)) return {};
  const result: JobUserStateMap = {};
  for (const [jobId, entry] of Object.entries(raw)) {
    if (!isRecord(entry)) continue;
    const status =
      typeof entry.status === 'string' && VALID_USER_STATUSES.has(entry.status as UserJobStatus)
        ? (entry.status as UserJobStatus)
        : 'new';
    const notes = typeof entry.notes === 'string' ? entry.notes : '';
    const updatedAt =
      typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString();
    const pinned = entry.pinned === true;
    if (status !== 'new' || notes.trim().length > 0 || pinned) {
      result[jobId] = { status, notes, updatedAt, ...(pinned ? { pinned: true } : {}) };
    }
  }
  return result;
}

function sanitizeSnapshots(raw: unknown): TrackedJobSnapshots {
  if (!isRecord(raw)) return {};
  const result: TrackedJobSnapshots = {};
  for (const value of Object.values(raw)) {
    const normalized = normalizeJobRecord(value);
    if (normalized) {
      result[normalized.id] = normalized;
    }
  }
  return result;
}

function readStoredState(): JobUserStateMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return sanitizeStateMap(parsed);
  } catch {
    return {};
  }
}

function readStoredSnapshots(): TrackedJobSnapshots {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return sanitizeSnapshots(parsed);
  } catch {
    return {};
  }
}

export function useJobUserState() {
  const [stateMap, setStateMap] = useState<JobUserStateMap>(() => readStoredState());
  const [snapshots, setSnapshots] = useState<TrackedJobSnapshots>(() => readStoredSnapshots());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateMap));
    } catch {
      // Ignore quota errors cleanly without crashing UI
    }
  }, [stateMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(snapshots));
    } catch {
      // Ignore quota errors cleanly without crashing UI
    }
  }, [snapshots]);

  const getJobState = useCallback(
    (jobId: string): JobUserEntry => {
      return stateMap[jobId] ?? { status: 'new', notes: '', updatedAt: '', pinned: false };
    },
    [stateMap],
  );

  const rememberJob = useCallback((job: JobRecord) => {
    const normalized = normalizeJobRecord(job) ?? job;
    setSnapshots((prev) => ({ ...prev, [normalized.id]: normalized }));
  }, []);

  const setJobStatus = useCallback(
    (job: JobRecord, status: UserJobStatus) => {
      if (SNAPSHOT_STATUSES.has(status)) {
        rememberJob(job);
      }
      setStateMap((prev) => {
        const existing = prev[job.id];
        const nextNotes = existing?.notes ?? '';
        const pinned = existing?.pinned === true;
        if (status === 'new' && nextNotes.trim().length === 0 && !pinned) {
          const copy = { ...prev };
          delete copy[job.id];
          return copy;
        }
        return {
          ...prev,
          [job.id]: {
            status,
            notes: nextNotes,
            updatedAt: new Date().toISOString(),
            ...(pinned ? { pinned: true } : {}),
          },
        };
      });
    },
    [rememberJob],
  );

  const setJobNotes = useCallback((jobId: string, notes: string) => {
    setStateMap((prev) => {
      const existing = prev[jobId];
      const nextStatus = existing?.status ?? 'new';
      const pinned = existing?.pinned === true;
      if (nextStatus === 'new' && notes.trim().length === 0 && !pinned) {
        const copy = { ...prev };
        delete copy[jobId];
        return copy;
      }
      return {
        ...prev,
        [jobId]: {
          status: nextStatus,
          notes,
          updatedAt: new Date().toISOString(),
          ...(pinned ? { pinned: true } : {}),
        },
      };
    });
  }, []);

  const pinJob = useCallback(
    (job: JobRecord) => {
      rememberJob(job);
      setStateMap((prev) => {
        const existing = prev[job.id];
        return {
          ...prev,
          [job.id]: {
            status: existing?.status ?? 'new',
            notes: existing?.notes ?? '',
            updatedAt: new Date().toISOString(),
            pinned: true,
          },
        };
      });
    },
    [rememberJob],
  );

  const exportBackup = useCallback((): ExportBackupResult => {
    const payload: BackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      entries: stateMap,
      trackedJobSnapshots: snapshots,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateSlug = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `soc-job-radar-state-${dateSlug}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return {
      entryCount: Object.keys(stateMap).length,
      snapshotCount: Object.keys(snapshots).length,
    };
  }, [stateMap, snapshots]);

  const importBackup = useCallback(async (file: File): Promise<ImportBackupResult> => {
    const text = await file.text();
    const parsed: unknown = JSON.parse(text);
    if (!isRecord(parsed)) {
      throw new Error('Invalid JSON backup file format.');
    }

    const rawEntries = 'entries' in parsed ? parsed.entries : parsed;
    const rawSnapshots =
      'trackedJobSnapshots' in parsed
        ? parsed.trackedJobSnapshots
        : 'snapshots' in parsed
          ? parsed.snapshots
          : {};

    const sanitized = sanitizeStateMap(rawEntries);
    const sanitizedSnapshots = sanitizeSnapshots(rawSnapshots);

    setStateMap((prev) => ({
      ...prev,
      ...sanitized,
    }));
    setSnapshots((prev) => ({
      ...prev,
      ...sanitizedSnapshots,
    }));

    return {
      importedCount: Object.keys(sanitized).length,
      importedSnapshotCount: Object.keys(sanitizedSnapshots).length,
    };
  }, []);

  return {
    stateMap,
    snapshots,
    getJobState,
    setJobStatus,
    setJobNotes,
    pinJob,
    exportBackup,
    importBackup,
  };
}
