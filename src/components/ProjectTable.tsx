import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Plus,
} from 'lucide-react';
import { ProjectRecord, SortDirection, SortField } from '../types/project';
import {
  formatDanishDate,
  formatDaysRemaining,
  formatDkk,
  getChecklistProgress,
  getDaysRemaining,
  getExpiryStatus,
  getExpiryStatusLabel,
  sanitizeExternalUrl,
} from '../utils/domainLifecycle';

interface ProjectTableProps {
  projects: ProjectRecord[];
  selectedProjectId: string | null;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
  onSelectProject: (project: ProjectRecord) => void;
  onResetFilters: () => void;
  onOpenNewProject: () => void;
  hasActiveFilters: boolean;
}

export function ProjectTable({
  projects,
  selectedProjectId,
  sortField,
  sortDirection,
  onSort,
  onSelectProject,
  onResetFilters,
  onOpenNewProject,
  hasActiveFilters,
}: ProjectTableProps) {
  if (projects.length === 0) {
    return (
      <div className="border border-[#E3DFD6] bg-white px-6 py-14 text-center">
        <h3 className="font-display text-base font-semibold text-[#181E1B]">
          {hasActiveFilters
            ? 'Ingen projekter matcher dine filtre'
            : 'Ingen projekter oprettet endnu'}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#545C57]">
          {hasActiveFilters
            ? 'Prøv at justere søgeordet eller ryd ejerskabs- og stadiefiltrene for at se hele registeret.'
            : 'Tilføj dit første domæne eller projekt for at holde styr på intro-perioder, fornyelser og DNS-nedgradering.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-md border border-[#DCD7CC] bg-white px-4 py-2 text-xs font-medium text-[#181E1B] hover:bg-[#F3F1EC]"
            >
              Nulstil filtre
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenNewProject}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#234237] px-4 py-2 text-xs font-medium text-white hover:bg-[#1A332A]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Opret første projekt</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const renderSortButton = (field: SortField, label: string, alignRight = false) => {
    const isActive = sortField === field;
    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 text-xs font-medium transition-colors hover:text-[#181E1B] ${
          isActive ? 'text-[#181E1B]' : 'text-[#545C57]'
        } ${alignRight ? 'ml-auto' : ''}`}
      >
        <span>{label}</span>
        <ArrowUpDown
          className={`h-3 w-3 ${isActive ? 'text-[#234237]' : 'text-[#8B928D]'}`}
          aria-hidden="true"
        />
        <span className="sr-only">
          {isActive
            ? sortDirection === 'asc'
              ? 'sorteret stigende'
              : 'sorteret faldende'
            : 'sortér'}
        </span>
      </button>
    );
  };

  return (
    <div className="overflow-hidden border border-[#E3DFD6] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E3DFD6] bg-[#F3F1EC]">
              <th scope="col" className="px-4 py-2.5">
                {renderSortButton('projectName', 'Projekt & domæne')}
              </th>
              <th scope="col" className="px-4 py-2.5">
                {renderSortButton('hostingProduct', 'Produkt & udbyder')}
              </th>
              <th scope="col" className="px-4 py-2.5">
                {renderSortButton('stage', 'Stadie & ejerskab')}
              </th>
              <th scope="col" className="px-4 py-2.5">
                {renderSortButton('introExpiryDate', 'Intro-udløb')}
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                {renderSortButton('renewalCostDkk', 'Fornyelse', true)}
              </th>
              <th scope="col" className="px-4 py-2.5 text-xs font-medium text-[#545C57]">
                DNS-tjek
              </th>
              <th scope="col" className="px-4 py-2.5 text-right text-xs font-medium text-[#545C57]">
                Links
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE5] text-sm">
            {projects.map((project) => {
              const days = getDaysRemaining(project.introExpiryDate);
              const status = getExpiryStatus(days);
              const statusLabel = getExpiryStatusLabel(status);
              const checklist = getChecklistProgress(project.dnsChecklist);
              const liveHref = sanitizeExternalUrl(project.liveUrl);
              const repoHref = sanitizeExternalUrl(project.repoUrl);
              const isSelected = selectedProjectId === project.id;

              const statusColorClass =
                status === 'expired'
                  ? 'text-[#B43425]'
                  : status === 'warning'
                    ? 'text-[#9A5B13]'
                    : status === 'ok'
                      ? 'text-[#1E6B47]'
                      : 'text-[#707873]';

              return (
                <tr
                  key={project.id}
                  tabIndex={0}
                  onClick={() => onSelectProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProject(project);
                    }
                  }}
                  className={`cursor-pointer transition-colors duration-150 focus:outline-none focus-visible:bg-[#F3F1EC] ${
                    isSelected
                      ? 'bg-[#F3F1EC]'
                      : 'bg-white hover:bg-[#FAF9F6]'
                  }`}
                >
                  {/* Project & Domain */}
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col">
                      <span className="font-medium text-[#181E1B]">
                        {project.projectName}
                      </span>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#636B66]">
                        <span className="font-mono text-[#434B46]">
                          {project.domain}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{project.category}</span>
                      </div>
                    </div>
                  </td>

                  {/* Product & Registrar */}
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col">
                      <span
                        className={`text-sm font-medium ${
                          project.hostingProduct === 'Basic Suite'
                            ? 'text-[#181E1B]'
                            : 'text-[#3B443F]'
                        }`}
                      >
                        {project.hostingProduct}
                      </span>
                      <span className="mt-0.5 text-xs text-[#636B66]">
                        {project.registrar}
                      </span>
                    </div>
                  </td>

                  {/* Stage & Ownership */}
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col">
                      <span className="text-sm text-[#181E1B]">
                        {project.stage}
                      </span>
                      <span className="mt-0.5 text-xs text-[#636B66]">
                        {project.ownership}
                      </span>
                    </div>
                  </td>

                  {/* Intro Expiry & Status */}
                  <td className="px-4 py-3 align-middle">
                    {status === 'unset' ? (
                      <span className="text-xs text-[#707873]">
                        Ikke angivet
                      </span>
                    ) : (
                      <div className="flex flex-col">
                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusColorClass}`}
                        >
                          {status === 'expired' && (
                            <AlertTriangle
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          {status === 'warning' && (
                            <Clock
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          {status === 'ok' && (
                            <CheckCircle2
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className="whitespace-nowrap">{statusLabel}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-[#545C57] tabular-nums">
                          <span>{formatDanishDate(project.introExpiryDate)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDaysRemaining(days)}</span>
                        </div>
                      </div>
                    )}
                  </td>

                  {/* Renewal Cost */}
                  <td
                    className={`px-4 py-3 text-right align-middle font-mono tabular-nums whitespace-nowrap ${
                      project.renewalCostDkk !== null
                        ? 'text-sm font-medium text-[#181E1B]'
                        : 'text-xs text-[#707873]'
                    }`}
                  >
                    {formatDkk(project.renewalCostDkk)}
                  </td>

                  {/* DNS Checklist Progress */}
                  <td className="px-4 py-3 align-middle">
                    <div className="flex flex-col">
                      <span
                        className={`font-mono text-xs font-medium tabular-nums ${
                          checklist.isComplete
                            ? 'text-[#1E6B47]'
                            : 'text-[#545C57]'
                        }`}
                      >
                        {checklist.completed}/{checklist.total} klar
                      </span>
                      <span className="mt-0.5 text-[11px] text-[#707873]">
                        {checklist.isComplete
                          ? 'DNS verificeret'
                          : project.hostingProduct === 'Basic Suite'
                            ? 'Afventer nedgradering'
                            : 'Delvist tjekket'}
                      </span>
                    </div>
                  </td>

                  {/* External Links */}
                  <td
                    className="px-4 py-3 text-right align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-2">
                      {liveHref ? (
                        <a
                          href={liveHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Åbn ${project.domain}`}
                          aria-label={`Åbn live-side for ${project.projectName}`}
                          className="rounded p-1.5 text-[#545C57] transition-colors hover:bg-[#EFECE5] hover:text-[#181E1B]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#8B928D]">Ikke angivet</span>
                      )}
                      {repoHref && (
                        <a
                          href={repoHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Åbn repository for ${project.projectName}`}
                          aria-label={`Åbn Git-repository for ${project.projectName}`}
                          className="rounded p-1.5 text-[#545C57] transition-colors hover:bg-[#EFECE5] hover:text-[#181E1B]"
                        >
                          <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
