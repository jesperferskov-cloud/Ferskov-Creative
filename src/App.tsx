import { useEffect, useMemo, useRef, useState } from 'react';
import { DnsChecklistOverview } from './components/DnsChecklistOverview';
import { FilterToolbar } from './components/FilterToolbar';
import { KpiStrip, QuickKpiFilter } from './components/KpiStrip';
import { ProjectInspectorDrawer } from './components/ProjectInspectorDrawer';
import { ProjectPipeline } from './components/ProjectPipeline';
import { ProjectTable } from './components/ProjectTable';
import { RenewalPanel } from './components/RenewalPanel';
import { ToastBanner, ToastMessage } from './components/ToastBanner';
import { TopBar } from './components/TopBar';
import { buildExportPayload, buildSeedProjects } from './data/seedProjects';
import {
  ActiveSection,
  DnsDowngradeChecklist,
  PROJECT_STAGES,
  ProjectOwnership,
  ProjectRecord,
  ProjectStage,
  SortDirection,
  SortField,
  ViewMode,
} from './types/project';
import {
  UNSET_LABEL,
  formatDkk,
  getDaysRemaining,
  isDnsOnlyProduct,
  parseImportedProjects,
  sumRenewalCosts,
} from './utils/domainLifecycle';
import {
  loadProjects,
  loadProjectsSync,
  saveProjects,
} from './utils/storage';

export default function App() {
  const [projects, setProjects] = useState<ProjectRecord[]>(() =>
    loadProjectsSync(),
  );
  const storageHydratedRef = useRef(false);
  const userMutatedRef = useRef(false);
  const lastPersistedJsonRef = useRef<string | null>(null);
  const latestProjectsRef = useRef<ProjectRecord[]>(projects);
  const [activeSection, setActiveSection] = useState<ActiveSection>('registry');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Filter & sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState<
    'Alle' | ProjectOwnership
  >('Alle');
  const [stageFilter, setStageFilter] = useState<'Alle' | ProjectStage>('Alle');
  const [quickKpiFilter, setQuickKpiFilter] = useState<QuickKpiFilter>('all');
  const [sortField, setSortField] = useState<SortField>('introExpiryDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('edit');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );

  // Toast feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const updateProjects = (
    updater: ProjectRecord[] | ((prev: ProjectRecord[]) => ProjectRecord[]),
  ) => {
    userMutatedRef.current = true;
    setProjects(updater);
  };

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const { projects: loaded } = await loadProjects(latestProjectsRef.current);
      if (cancelled) return;

      if (userMutatedRef.current) {
        storageHydratedRef.current = true;
        const serializedCurrent = JSON.stringify(latestProjectsRef.current);
        lastPersistedJsonRef.current = serializedCurrent;
        void saveProjects(latestProjectsRef.current);
        return;
      }

      const serializedLoaded = JSON.stringify(loaded);
      lastPersistedJsonRef.current = serializedLoaded;
      storageHydratedRef.current = true;

      if (serializedLoaded !== JSON.stringify(latestProjectsRef.current)) {
        latestProjectsRef.current = loaded;
        setProjects(loaded);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    latestProjectsRef.current = projects;
    if (!storageHydratedRef.current) return;

    const serialized = JSON.stringify(projects);
    if (serialized === lastPersistedJsonRef.current) return;

    lastPersistedJsonRef.current = serialized;
    void saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (tone: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), tone, text });
  };

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  const filteredAndSortedProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = projects.filter((project) => {
      if (ownershipFilter !== 'Alle' && project.ownership !== ownershipFilter) {
        return false;
      }
      if (stageFilter !== 'Alle' && project.stage !== stageFilter) {
        return false;
      }
      if (quickKpiFilter === 'expiring30') {
        const days = getDaysRemaining(project.introExpiryDate);
        if (days === null || days > 30) return false;
      } else if (quickKpiFilter === 'dnsOnly') {
        if (!isDnsOnlyProduct(project.hostingProduct)) return false;
      } else if (quickKpiFilter === 'prodMvp') {
        if (
          project.stage !== 'Produktion' &&
          project.stage !== 'Alpha/Beta' &&
          project.category !== 'MVP'
        ) {
          return false;
        }
      }

      if (!query) return true;
      const haystack = [
        project.projectName,
        project.domain,
        project.registrar,
        project.hostingProduct,
        project.stage,
        project.ownership,
        project.category,
        project.notes,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'projectName':
          cmp = a.projectName.localeCompare(b.projectName, 'da');
          break;
        case 'introExpiryDate': {
          const aDays = getDaysRemaining(a.introExpiryDate);
          const bDays = getDaysRemaining(b.introExpiryDate);
          if (aDays === null && bDays === null) {
            return a.projectName.localeCompare(b.projectName, 'da');
          }
          if (aDays === null) return 1;
          if (bDays === null) return -1;
          cmp = aDays - bDays;
          break;
        }
        case 'renewalCostDkk': {
          const aCost = a.renewalCostDkk;
          const bCost = b.renewalCostDkk;
          if (aCost === null && bCost === null) {
            return a.projectName.localeCompare(b.projectName, 'da');
          }
          if (aCost === null) return 1;
          if (bCost === null) return -1;
          cmp = aCost - bCost;
          break;
        }
        case 'hostingProduct':
          cmp = a.hostingProduct.localeCompare(b.hostingProduct, 'da');
          break;
        case 'stage':
          cmp =
            PROJECT_STAGES.indexOf(a.stage) - PROJECT_STAGES.indexOf(b.stage);
          break;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [
    projects,
    searchQuery,
    ownershipFilter,
    stageFilter,
    quickKpiFilter,
    sortField,
    sortDirection,
  ]);

  const annualRenewalSummary = useMemo(
    () => sumRenewalCosts(projects),
    [projects],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    ownershipFilter !== 'Alle' ||
    stageFilter !== 'Alle' ||
    quickKpiFilter !== 'all';

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setOwnershipFilter('Alle');
    setStageFilter('Alle');
    setQuickKpiFilter('all');
  };

  const handleOpenNewProject = () => {
    setSelectedProjectId(null);
    setDrawerMode('create');
    setDrawerOpen(true);
  };

  const handleSelectProject = (project: ProjectRecord) => {
    setSelectedProjectId(project.id);
    setDrawerMode('edit');
    setDrawerOpen(true);
  };

  const handleSaveProject = (updated: ProjectRecord, isNew: boolean) => {
    if (isNew) {
      updateProjects((prev) => [updated, ...prev]);
      showToast('success', `${updated.projectName} blev oprettet i registeret.`);
    } else {
      updateProjects((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      showToast('success', `Ændringer til ${updated.projectName} blev gemt.`);
    }
    setDrawerOpen(false);
    setSelectedProjectId(null);
  };

  const handleDeleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    updateProjects((prev) => prev.filter((item) => item.id !== projectId));
    setDrawerOpen(false);
    setSelectedProjectId(null);
    showToast(
      'success',
      `${target ? target.projectName : 'Projektet'} blev slettet.`,
    );
  };

  const handleChangeStage = (projectId: string, stage: ProjectStage) => {
    const target = projects.find((p) => p.id === projectId);
    updateProjects((prev) =>
      prev.map((item) =>
        item.id === projectId
          ? { ...item, stage, updatedAt: new Date().toISOString() }
          : item,
      ),
    );
    if (target && target.stage !== stage) {
      showToast('success', `${target.projectName} flyttet til ${stage}.`);
    }
  };

  const handleToggleChecklistItem = (
    projectId: string,
    key: keyof DnsDowngradeChecklist,
  ) => {
    updateProjects((prev) =>
      prev.map((item) =>
        item.id === projectId
          ? {
              ...item,
              dnsChecklist: {
                ...item.dnsChecklist,
                [key]: !item.dnsChecklist[key],
              },
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
  };

  const handleCompleteDowngradeToDns = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    updateProjects((prev) =>
      prev.map((item) =>
        item.id === projectId
          ? {
              ...item,
              hostingProduct: 'DNS Service',
              renewalCostDkk:
                item.renewalCostDkk !== null && item.renewalCostDkk > 150
                  ? 99
                  : item.renewalCostDkk,
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
    if (target) {
      showToast('success', `${target.domain} er opdateret til DNS Service.`);
    }
  };

  const handleExportJson = () => {
    const payload = buildExportPayload(projects);
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ferskov-creative-projects.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(
      'success',
      `Eksporterede ${projects.length} projekter til ferskov-creative-projects.json.`,
    );
  };

  const handleImportJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const { projects: imported, error } = parseImportedProjects(content);
      if (error || !imported) {
        showToast('error', error || 'Importen mislykkedes.');
        return;
      }
      updateProjects(imported);
      handleResetFilters();
      showToast(
        'success',
        `Importerede ${imported.length} projekter fra ${file.name}.`,
      );
    };
    reader.onerror = () => {
      showToast('error', 'Kunne ikke læse den valgte fil.');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleResetSeed = () => {
    const seed = buildSeedProjects();
    updateProjects(seed);
    handleResetFilters();
    showToast(
      'success',
      'Registeret blev nulstillet til de 7 Simply.com-domæner.',
    );
  };

  const handleSelectSection = (section: ActiveSection) => {
    setActiveSection(section);
  };

  return (
    <div id="top" className="min-h-screen bg-[#F8F7F4] text-[#181E1B]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onOpenNewProject={handleOpenNewProject}
      />

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Page Heading + Mobile Section Switch */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#181E1B] sm:text-[28px]">
              Ferskov Creative — Kontrolcenter
            </h1>
            <p className="mt-1 text-sm text-[#545C57]">
              Samlet overblik over domæner, websites, web apps, MVP&apos;er og
              Simply.com-fornyelser.
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <div className="text-left sm:text-right">
              <div className="text-[11px] font-medium text-[#636B66]">
                Samlet årlig fornyelse
              </div>
              <div
                className={`font-mono text-base tabular-nums ${
                  annualRenewalSummary.pricedCount > 0
                    ? 'font-semibold text-[#181E1B]'
                    : 'text-sm text-[#707873]'
                }`}
              >
                {annualRenewalSummary.pricedCount > 0
                  ? `${formatDkk(annualRenewalSummary.total)}/år`
                  : UNSET_LABEL}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Strip (visible below md) */}
        <div
          role="tablist"
          aria-label="Sektioner"
          className="mb-4 flex items-center gap-1 rounded-md bg-[#EFECE5] p-1 md:hidden"
        >
          {(
            [
              { id: 'registry', label: 'Register' },
              { id: 'renewals', label: 'Næste 90 dage' },
              { id: 'dns', label: 'DNS-tjek' },
            ] as { id: ActiveSection; label: string }[]
          ).map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectSection(tab.id)}
                className={`flex-1 rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#181E1B] shadow-[0_1px_2px_rgba(24,30,27,0.08)]'
                    : 'text-[#545C57]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-5">
          {/* Compact KPI Strip */}
          <KpiStrip
            projects={projects}
            activeQuickFilter={quickKpiFilter}
            onSelectQuickFilter={(filter) => {
              setQuickKpiFilter(filter);
              if (activeSection !== 'registry') {
                setActiveSection('registry');
              }
            }}
          />

          {/* Section Views */}
          {activeSection === 'registry' && (
            <>
              <FilterToolbar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                ownershipFilter={ownershipFilter}
                onOwnershipChange={setOwnershipFilter}
                stageFilter={stageFilter}
                onStageChange={setStageFilter}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onExportJson={handleExportJson}
                onImportJsonFile={handleImportJsonFile}
                onResetSeed={handleResetSeed}
                filteredCount={filteredAndSortedProjects.length}
                totalCount={projects.length}
              />

              {viewMode === 'table' ? (
                <ProjectTable
                  projects={filteredAndSortedProjects}
                  selectedProjectId={selectedProjectId}
                  sortField={sortField}
                  sortDirection={sortDirection}
                  onSort={handleSort}
                  onSelectProject={handleSelectProject}
                  onResetFilters={handleResetFilters}
                  onOpenNewProject={handleOpenNewProject}
                  hasActiveFilters={hasActiveFilters}
                />
              ) : (
                <ProjectPipeline
                  projects={filteredAndSortedProjects}
                  selectedProjectId={selectedProjectId}
                  onSelectProject={handleSelectProject}
                  onChangeStage={handleChangeStage}
                  onResetFilters={handleResetFilters}
                  hasActiveFilters={hasActiveFilters}
                />
              )}

              {/* Upcoming 90-day renewals right below the main registry */}
              <RenewalPanel
                projects={projects}
                onSelectProject={handleSelectProject}
              />
            </>
          )}

          {activeSection === 'renewals' && (
            <RenewalPanel
              projects={projects}
              onSelectProject={handleSelectProject}
              focusMode
            />
          )}

          {activeSection === 'dns' && (
            <DnsChecklistOverview
              projects={projects}
              onToggleChecklistItem={handleToggleChecklistItem}
              onCompleteDowngradeToDns={handleCompleteDowngradeToDns}
              onSelectProject={handleSelectProject}
            />
          )}
        </div>
      </main>

      <footer className="mt-12 border-t border-[#E3DFD6] bg-[#F8F7F4]">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 py-5 text-xs text-[#636B66] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            Ferskov Creative · Kontrolcenter — Lokalt lagret i browseren med
            JSON-eksport
          </span>
          <a
            href="mailto:jesper@ferskov.dk"
            className="text-[#545C57] hover:text-[#181E1B] hover:underline"
          >
            jesper@ferskov.dk
          </a>
        </div>
      </footer>

      <ProjectInspectorDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        project={selectedProject}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedProjectId(null);
        }}
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
