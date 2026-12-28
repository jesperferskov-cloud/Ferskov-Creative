export type HostingProduct = 'Basic Suite' | 'DNS Service' | 'Vercel Only' | 'Other';

export type ProjectStage = 'Idé' | 'Alpha/Beta' | 'Produktion' | 'Pause/Arkiv';

export type ProjectOwnership = 'Privat' | 'Firma';

export type ProjectCategory = 'Website' | 'Web App' | 'Mobil App' | 'MVP';

export type ViewMode = 'table' | 'pipeline';

export type ActiveSection = 'registry' | 'renewals' | 'dns';

export type ExpiryStatus = 'ok' | 'warning' | 'expired' | 'unset';

export interface DnsDowngradeChecklist {
  backupFiles: boolean;
  verifyDnsRecords: boolean;
  switchToDnsProduct: boolean;
}

export interface ProjectRecord {
  id: string;
  projectName: string;
  category: ProjectCategory;
  domain: string;
  registrar: string;
  hostingProduct: HostingProduct;
  domainPurchaseDate: string;
  introExpiryDate: string;
  renewalCostDkk: number | null;
  stage: ProjectStage;
  ownership: ProjectOwnership;
  repoUrl: string;
  liveUrl: string;
  notes: string;
  dnsChecklist: DnsDowngradeChecklist;
  updatedAt: string;
}

export interface ProjectRegistryExport {
  schemaVersion: 1;
  exportedAt: string;
  source: 'Ferskov Creative';
  projects: ProjectRecord[];
}

export type SortField =
  | 'projectName'
  | 'introExpiryDate'
  | 'renewalCostDkk'
  | 'stage'
  | 'hostingProduct';

export type SortDirection = 'asc' | 'desc';

export const HOSTING_PRODUCTS: HostingProduct[] = [
  'Basic Suite',
  'DNS Service',
  'Vercel Only',
  'Other',
];

export const PROJECT_STAGES: ProjectStage[] = [
  'Idé',
  'Alpha/Beta',
  'Produktion',
  'Pause/Arkiv',
];

export const PROJECT_OWNERSHIPS: ProjectOwnership[] = ['Privat', 'Firma'];

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Website',
  'Web App',
  'Mobil App',
  'MVP',
];
