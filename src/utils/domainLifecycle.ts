import {
  DnsDowngradeChecklist,
  ExpiryStatus,
  HOSTING_PRODUCTS,
  HostingProduct,
  PROJECT_CATEGORIES,
  PROJECT_OWNERSHIPS,
  PROJECT_STAGES,
  ProjectCategory,
  ProjectOwnership,
  ProjectRecord,
  ProjectRegistryExport,
  ProjectStage,
} from '../types/project';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export const UNSET_LABEL = 'Ikke angivet';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysRemaining(isoDate: string): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / MS_PER_DAY);
}

export function getExpiryStatus(daysRemaining: number | null): ExpiryStatus {
  if (daysRemaining === null) return 'unset';
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= 30) return 'warning';
  return 'ok';
}

export function getExpiryStatusLabel(status: ExpiryStatus): string {
  switch (status) {
    case 'expired':
      return 'Handling påkrævet';
    case 'warning':
      return 'Udløber ≤ 30 d.';
    case 'ok':
      return 'OK';
    case 'unset':
      return UNSET_LABEL;
  }
}

export function formatDaysRemaining(daysRemaining: number | null): string {
  if (daysRemaining === null) {
    return UNSET_LABEL;
  }
  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return overdue === 1 ? '1 dag over' : `${overdue} dage over`;
  }
  if (daysRemaining === 0) {
    return 'Udløber i dag';
  }
  if (daysRemaining === 1) {
    return '1 dag tilbage';
  }
  return `${daysRemaining} dage tilbage`;
}

export function formatDanishDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return UNSET_LABEL;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('da-DK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDkk(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return UNSET_LABEL;
  }
  const safe = Math.max(0, Math.round(amount));
  return `${new Intl.NumberFormat('da-DK').format(safe)} kr.`;
}

export function sumRenewalCosts(projects: ProjectRecord[]): {
  total: number;
  pricedCount: number;
} {
  let total = 0;
  let pricedCount = 0;
  for (const project of projects) {
    if (
      project.renewalCostDkk !== null &&
      Number.isFinite(project.renewalCostDkk)
    ) {
      total += Math.max(0, Math.round(project.renewalCostDkk));
      pricedCount += 1;
    }
  }
  return { total, pricedCount };
}

export function getChecklistProgress(checklist: DnsDowngradeChecklist): {
  completed: number;
  total: number;
  isComplete: boolean;
} {
  const items = [
    checklist.backupFiles,
    checklist.verifyDnsRecords,
    checklist.switchToDnsProduct,
  ];
  const completed = items.filter(Boolean).length;
  return {
    completed,
    total: 3,
    isComplete: completed === 3,
  };
}

export function isDnsOnlyProduct(product: HostingProduct): boolean {
  return product === 'DNS Service' || product === 'Vercel Only';
}

export function sanitizeExternalUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const parsed = new URL(normalized);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function generateProjectId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `proj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyProject(): ProjectRecord {
  return {
    id: generateProjectId(),
    projectName: '',
    category: 'Web App',
    domain: '',
    registrar: 'Simply.com',
    hostingProduct: 'DNS Service',
    domainPurchaseDate: '',
    introExpiryDate: '',
    renewalCostDkk: null,
    stage: 'Idé',
    ownership: 'Privat',
    repoUrl: '',
    liveUrl: '',
    notes: '',
    dnsChecklist: {
      backupFiles: false,
      verifyDnsRecords: false,
      switchToDnsProduct: false,
    },
    updatedAt: new Date().toISOString(),
  };
}

function isValidIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function parseImportedProjects(rawJson: string): {
  projects: ProjectRecord[] | null;
  error: string | null;
} {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const list: unknown[] | null = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' &&
          parsed !== null &&
          Array.isArray((parsed as Partial<ProjectRegistryExport>).projects)
        ? ((parsed as ProjectRegistryExport).projects as unknown[])
        : null;

    if (!list) {
      return {
        projects: null,
        error: 'JSON-filen mangler en gyldig projektliste.',
      };
    }

    const sanitized: ProjectRecord[] = [];

    for (const entry of list) {
      if (typeof entry !== 'object' || entry === null) continue;
      const obj = entry as Record<string, unknown>;
      const projectName =
        typeof obj.projectName === 'string' ? obj.projectName.trim() : '';
      const domain = typeof obj.domain === 'string' ? obj.domain.trim() : '';
      if (!projectName && !domain) continue;

      const hostingProduct: HostingProduct = HOSTING_PRODUCTS.includes(
        obj.hostingProduct as HostingProduct,
      )
        ? (obj.hostingProduct as HostingProduct)
        : 'Other';

      const stage: ProjectStage = PROJECT_STAGES.includes(
        obj.stage as ProjectStage,
      )
        ? (obj.stage as ProjectStage)
        : 'Idé';

      const ownership: ProjectOwnership = PROJECT_OWNERSHIPS.includes(
        obj.ownership as ProjectOwnership,
      )
        ? (obj.ownership as ProjectOwnership)
        : 'Privat';

      const category: ProjectCategory = PROJECT_CATEGORIES.includes(
        obj.category as ProjectCategory,
      )
        ? (obj.category as ProjectCategory)
        : 'Web App';

      const rawChecklist =
        typeof obj.dnsChecklist === 'object' && obj.dnsChecklist !== null
          ? (obj.dnsChecklist as Record<string, unknown>)
          : {};

      const parsedCost =
        typeof obj.renewalCostDkk === 'number' &&
        Number.isFinite(obj.renewalCostDkk) &&
        obj.renewalCostDkk >= 0
          ? Math.round(obj.renewalCostDkk)
          : null;

      sanitized.push({
        id:
          typeof obj.id === 'string' && obj.id.trim().length > 0
            ? obj.id.trim()
            : generateProjectId(),
        projectName: projectName || domain,
        category,
        domain: domain || 'intet-domæne.dk',
        registrar:
          typeof obj.registrar === 'string' && obj.registrar.trim()
            ? obj.registrar.trim()
            : 'Simply.com',
        hostingProduct,
        domainPurchaseDate: isValidIsoDate(obj.domainPurchaseDate)
          ? obj.domainPurchaseDate
          : '',
        introExpiryDate: isValidIsoDate(obj.introExpiryDate)
          ? obj.introExpiryDate
          : '',
        renewalCostDkk: parsedCost,
        stage,
        ownership,
        repoUrl: typeof obj.repoUrl === 'string' ? obj.repoUrl.trim() : '',
        liveUrl: typeof obj.liveUrl === 'string' ? obj.liveUrl.trim() : '',
        notes: typeof obj.notes === 'string' ? obj.notes : '',
        dnsChecklist: {
          backupFiles: Boolean(rawChecklist.backupFiles),
          verifyDnsRecords: Boolean(rawChecklist.verifyDnsRecords),
          switchToDnsProduct: Boolean(rawChecklist.switchToDnsProduct),
        },
        updatedAt:
          typeof obj.updatedAt === 'string'
            ? obj.updatedAt
            : new Date().toISOString(),
      });
    }

    if (sanitized.length === 0) {
      return {
        projects: null,
        error: 'Ingen gyldige projekter blev fundet i filen.',
      };
    }

    return { projects: sanitized, error: null };
  } catch {
    return {
      projects: null,
      error: 'Kunne ikke læse JSON-filen. Kontrollér syntaksen og prøv igen.',
    };
  }
}
