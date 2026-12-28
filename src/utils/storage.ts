import { isTauri } from '@tauri-apps/api/core';
import {
  STORAGE_KEY,
  buildExportPayload,
  buildSeedProjects,
} from '../data/seedProjects';
import { ProjectRecord, ProjectRegistryExport } from '../types/project';
import { parseImportedProjects } from './domainLifecycle';

export { STORAGE_KEY };
export const TAURI_DATA_FILE = 'ferskov-creative-projects.json';

export type StorageBackend = 'tauri-file' | 'local-storage';

interface TauriV1FsGlobal {
  BaseDirectory?: {
    AppLocalData?: number;
  };
  createDir?: (
    dir: string,
    options?: { dir?: number; recursive?: boolean },
  ) => Promise<void>;
  exists?: (path: string, options?: { dir?: number }) => Promise<boolean>;
  readTextFile?: (path: string, options?: { dir?: number }) => Promise<string>;
  writeTextFile?: (
    file: string | { path: string; contents: string },
    contents?: string,
    options?: { dir?: number },
  ) => Promise<void>;
}

interface TauriWindow extends Window {
  __TAURI_INTERNALS__?: unknown;
  __TAURI__?: {
    fs?: TauriV1FsGlobal;
  };
}

/**
 * Returns true when the app is executing inside a Tauri desktop WebView
 * (supports both Tauri v2 and Tauri v1 runtimes).
 */
export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    if (isTauri()) {
      return true;
    }
  } catch {
    // Ignore and fall back to window global checks
  }
  const win = window as TauriWindow;
  return '__TAURI_INTERNALS__' in win || '__TAURI__' in win;
}

/**
 * Parses stored JSON from either a raw ProjectRecord[] array (localStorage format)
 * or a ProjectRegistryExport envelope ({ schemaVersion, exportedAt, source, projects }).
 * Preserves an intentional empty array ([] or { projects: [] }).
 */
function parseStoredProjects(raw: string): ProjectRecord[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    const list: unknown[] | null = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' &&
          parsed !== null &&
          Array.isArray((parsed as Partial<ProjectRegistryExport>).projects)
        ? ((parsed as ProjectRegistryExport).projects as unknown[])
        : null;

    if (!list) {
      return null;
    }
    if (list.length === 0) {
      return [];
    }

    const { projects } = parseImportedProjects(raw);
    return projects;
  } catch {
    return null;
  }
}

export function loadProjectsFromLocalStorage(): ProjectRecord[] | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return parseStoredProjects(raw);
  } catch {
    return null;
  }
}

export function saveProjectsToLocalStorage(projects: ProjectRecord[]): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota or restricted-environment errors
  }
}

/**
 * Synchronous bootstrap read used for initial React state so the UI renders
 * immediately without flicker. Does not write to Tauri disk storage.
 */
export function loadProjectsSync(): ProjectRecord[] {
  const fromLocalStorage = loadProjectsFromLocalStorage();
  if (fromLocalStorage !== null) {
    return fromLocalStorage;
  }
  return buildSeedProjects();
}

type TauriReadResult =
  | { status: 'ok'; projects: ProjectRecord[] }
  | { status: 'missing' }
  | { status: 'invalid' }
  | { status: 'unavailable' };

async function readProjectsFromTauriFile(): Promise<TauriReadResult> {
  // Primary path: Tauri v2 official filesystem plugin (@tauri-apps/plugin-fs)
  try {
    const fsPlugin = await import('@tauri-apps/plugin-fs');
    const baseDir = fsPlugin.BaseDirectory.AppLocalData;

    const fileExists = await fsPlugin.exists(TAURI_DATA_FILE, { baseDir });
    if (!fileExists) {
      return { status: 'missing' };
    }

    const raw = await fsPlugin.readTextFile(TAURI_DATA_FILE, { baseDir });
    const parsed = parseStoredProjects(raw);
    if (parsed === null) {
      return { status: 'invalid' };
    }
    return { status: 'ok', projects: parsed };
  } catch {
    // Fall through to optional Tauri v1 global fs API if present
  }

  // Secondary fallback: Tauri v1 withGlobalTauri fs API
  try {
    const tauriFs = (window as TauriWindow).__TAURI__?.fs;
    const appLocalDataDir = tauriFs?.BaseDirectory?.AppLocalData;
    if (
      tauriFs &&
      typeof tauriFs.readTextFile === 'function' &&
      appLocalDataDir !== undefined
    ) {
      if (typeof tauriFs.exists === 'function') {
        const fileExists = await tauriFs.exists(TAURI_DATA_FILE, {
          dir: appLocalDataDir,
        });
        if (!fileExists) {
          return { status: 'missing' };
        }
      }
      const raw = await tauriFs.readTextFile(TAURI_DATA_FILE, {
        dir: appLocalDataDir,
      });
      const parsed = parseStoredProjects(raw);
      if (parsed === null) {
        return { status: 'invalid' };
      }
      return { status: 'ok', projects: parsed };
    }
  } catch {
    // Fall back to localStorage
  }

  return { status: 'unavailable' };
}

async function writeSerializedToTauriFile(jsonContent: string): Promise<boolean> {
  // Primary path: Tauri v2 official filesystem plugin (@tauri-apps/plugin-fs)
  try {
    const fsPlugin = await import('@tauri-apps/plugin-fs');
    const baseDir = fsPlugin.BaseDirectory.AppLocalData;

    try {
      await fsPlugin.mkdir('', { baseDir, recursive: true });
    } catch {
      // Directory may already exist or be pre-created by the OS/sandbox
    }

    await fsPlugin.writeTextFile(TAURI_DATA_FILE, jsonContent, { baseDir });
    return true;
  } catch {
    // Fall through to optional Tauri v1 global fs API if present
  }

  // Secondary fallback: Tauri v1 withGlobalTauri fs API
  try {
    const tauriFs = (window as TauriWindow).__TAURI__?.fs;
    const appLocalDataDir = tauriFs?.BaseDirectory?.AppLocalData;
    if (
      tauriFs &&
      typeof tauriFs.writeTextFile === 'function' &&
      appLocalDataDir !== undefined
    ) {
      if (typeof tauriFs.createDir === 'function') {
        try {
          await tauriFs.createDir('', {
            dir: appLocalDataDir,
            recursive: true,
          });
        } catch {
          // Directory may already exist
        }
      }
      await tauriFs.writeTextFile(TAURI_DATA_FILE, jsonContent, {
        dir: appLocalDataDir,
      });
      return true;
    }
  } catch {
    // Fall back to localStorage
  }

  return false;
}

// Serialized write queue so rapid edits never interleave or corrupt the JSON file
let pendingTauriJson: string | null = null;
let activeTauriWrite: Promise<boolean> | null = null;

function enqueueTauriFileWrite(jsonContent: string): Promise<boolean> {
  pendingTauriJson = jsonContent;

  if (activeTauriWrite) {
    return activeTauriWrite;
  }

  activeTauriWrite = (async () => {
    let lastResult = false;
    try {
      while (pendingTauriJson !== null) {
        const nextPayload = pendingTauriJson;
        pendingTauriJson = null;
        lastResult = await writeSerializedToTauriFile(nextPayload);
      }
    } finally {
      activeTauriWrite = null;
    }
    return lastResult;
  })();

  return activeTauriWrite;
}

/**
 * Loads projects from the active persistence backend:
 * - Inside Tauri: reads `ferskov-creative-projects.json` from `AppLocalData`
 *   (e.g. `~/Library/Application Support/<identifier>/ferskov-creative-projects.json` on macOS).
 *   If the file does not exist yet, initializes it from localStorage or the 7 Simply.com seed projects.
 * - In the browser (or if Tauri FS is unavailable): falls back to `localStorage`
 *   under `ferskov_creative_projects_v2`.
 */
export async function loadProjects(
  fallbackSeed?: ProjectRecord[],
): Promise<{ projects: ProjectRecord[]; backend: StorageBackend }> {
  const localProjects = loadProjectsFromLocalStorage();

  if (isTauriRuntime()) {
    const result = await readProjectsFromTauriFile();

    if (result.status === 'ok') {
      saveProjectsToLocalStorage(result.projects);
      return { projects: result.projects, backend: 'tauri-file' };
    }

    if (result.status === 'missing' || result.status === 'invalid') {
      const initial = localProjects ?? fallbackSeed ?? buildSeedProjects();
      saveProjectsToLocalStorage(initial);
      const serialized = JSON.stringify(buildExportPayload(initial), null, 2);
      const written = await enqueueTauriFileWrite(serialized);
      return {
        projects: initial,
        backend: written ? 'tauri-file' : 'local-storage',
      };
    }
  }

  if (localProjects !== null) {
    return { projects: localProjects, backend: 'local-storage' };
  }

  const seed = fallbackSeed ?? buildSeedProjects();
  saveProjectsToLocalStorage(seed);
  return { projects: seed, backend: 'local-storage' };
}

/**
 * Saves projects automatically:
 * - Always updates `localStorage` (`ferskov_creative_projects_v2`) as fallback/cache.
 * - Inside Tauri, automatically writes pretty-printed JSON to `ferskov-creative-projects.json`
 *   in the app's local data directory (`BaseDirectory.AppLocalData`).
 */
export async function saveProjects(
  projects: ProjectRecord[],
): Promise<StorageBackend> {
  saveProjectsToLocalStorage(projects);

  if (isTauriRuntime()) {
    const serialized = JSON.stringify(buildExportPayload(projects), null, 2);
    const written = await enqueueTauriFileWrite(serialized);
    if (written) {
      return 'tauri-file';
    }
  }

  return 'local-storage';
}
