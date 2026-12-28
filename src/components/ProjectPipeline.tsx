import { DragEvent, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  GripVertical,
} from 'lucide-react';
import { PROJECT_STAGES, ProjectRecord, ProjectStage } from '../types/project';
import {
  UNSET_LABEL,
  formatDanishDate,
  formatDaysRemaining,
  formatDkk,
  getChecklistProgress,
  getDaysRemaining,
  getExpiryStatus,
  getExpiryStatusLabel,
  sanitizeExternalUrl,
  sumRenewalCosts,
} from '../utils/domainLifecycle';

interface ProjectPipelineProps {
  projects: ProjectRecord[];
  selectedProjectId: string | null;
  onSelectProject: (project: ProjectRecord) => void;
  onChangeStage: (projectId: string, stage: ProjectStage) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

export function ProjectPipeline({
  projects,
  selectedProjectId,
  onSelectProject,
  onChangeStage,
  onResetFilters,
  hasActiveFilters,
}: ProjectPipelineProps) {
  const [draggingProjectId, setDraggingProjectId] = useState<string | null>(
    null,
  );
  const [dragOverStage, setDragOverStage] = useState<ProjectStage | null>(null);
  const suppressClickRef = useRef(false);

  if (projects.length === 0) {
    return (
      <div className="border border-[#E3DFD6] bg-white px-6 py-14 text-center">
        <h3 className="font-display text-base font-semibold text-[#181E1B]">
          Ingen projekter i denne visning
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#545C57]">
          {hasActiveFilters
            ? 'Ryd dine aktive filtre for at vise hele pipeline-oversigten.'
            : 'Opret et nyt projekt i Ferskov Creative for at se det i pipelinen.'}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded-md border border-[#DCD7CC] bg-white px-4 py-2 text-xs font-medium text-[#181E1B] hover:bg-[#F3F1EC]"
          >
            Nulstil filtre
          </button>
        )}
      </div>
    );
  }

  const draggedProject = draggingProjectId
    ? projects.find((p) => p.id === draggingProjectId) ?? null
    : null;

  const handleCardDragStart = (
    e: DragEvent<HTMLElement>,
    project: ProjectRecord,
  ) => {
    suppressClickRef.current = true;
    setDraggingProjectId(project.id);
    e.dataTransfer.setData('text/plain', project.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCardDragEnd = () => {
    setDraggingProjectId(null);
    setDragOverStage(null);
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);
  };

  const handleColumnDragOver = (
    e: DragEvent<HTMLElement>,
    stage: ProjectStage,
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleColumnDragLeave = (
    e: DragEvent<HTMLElement>,
    stage: ProjectStage,
  ) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      if (dragOverStage === stage) {
        setDragOverStage(null);
      }
    }
  };

  const handleColumnDrop = (e: DragEvent<HTMLElement>, stage: ProjectStage) => {
    e.preventDefault();
    const projectId =
      e.dataTransfer.getData('text/plain') || draggingProjectId;
    setDragOverStage(null);
    setDraggingProjectId(null);

    if (projectId) {
      const target = projects.find((p) => p.id === projectId);
      if (target && target.stage !== stage) {
        onChangeStage(projectId, stage);
      }
    }

    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {PROJECT_STAGES.map((stage) => {
        const stageProjects = projects.filter((p) => p.stage === stage);
        const stageCost = sumRenewalCosts(stageProjects);
        const isDropTarget =
          dragOverStage === stage &&
          draggedProject !== null &&
          draggedProject.stage !== stage;

        return (
          <section
            key={stage}
            aria-label={`Stadie: ${stage}`}
            onDragOver={(e) => handleColumnDragOver(e, stage)}
            onDragLeave={(e) => handleColumnDragLeave(e, stage)}
            onDrop={(e) => handleColumnDrop(e, stage)}
            className={`flex flex-col transition-colors duration-150 ${
              isDropTarget
                ? 'border-2 border-dashed border-[#234237] bg-[#EEF4F0]'
                : 'border border-[#E3DFD6] bg-[#FAF9F6]'
            }`}
          >
            <div
              className={`flex items-baseline justify-between border-b px-4 py-3 transition-colors duration-150 ${
                isDropTarget
                  ? 'border-[#234237]/30 bg-[#E4EFE8]'
                  : 'border-[#E3DFD6] bg-[#F3F1EC]'
              }`}
            >
              <div className="flex items-baseline gap-2">
                <h3 className="font-display text-sm font-semibold text-[#181E1B]">
                  {stage}
                </h3>
                <span className="font-mono text-xs text-[#636B66] tabular-nums">
                  {stageProjects.length}
                </span>
              </div>
              <span className="font-mono text-xs text-[#545C57] tabular-nums">
                {stageCost.pricedCount > 0
                  ? `${formatDkk(stageCost.total)}/år`
                  : UNSET_LABEL}
              </span>
            </div>

            {isDropTarget && (
              <div className="border-b border-dashed border-[#234237]/30 bg-[#E4EFE8]/70 px-4 py-2 text-xs font-medium text-[#234237]">
                Slip kortet her for at flytte til {stage}
              </div>
            )}

            <div className="flex flex-1 flex-col divide-y divide-[#E3DFD6]">
              {stageProjects.length === 0 ? (
                <div className="flex flex-1 items-center px-4 py-10 text-xs text-[#707873]">
                  {isDropTarget
                    ? `Flyt til ${stage}`
                    : `Ingen projekter i ${stage.toLowerCase()}.`}
                </div>
              ) : (
                stageProjects.map((project) => {
                  const days = getDaysRemaining(project.introExpiryDate);
                  const status = getExpiryStatus(days);
                  const statusLabel = getExpiryStatusLabel(status);
                  const checklist = getChecklistProgress(project.dnsChecklist);
                  const liveHref = sanitizeExternalUrl(project.liveUrl);
                  const repoHref = sanitizeExternalUrl(project.repoUrl);
                  const isSelected = selectedProjectId === project.id;
                  const isBeingDragged = draggingProjectId === project.id;

                  const statusColorClass =
                    status === 'expired'
                      ? 'text-[#B43425]'
                      : status === 'warning'
                        ? 'text-[#9A5B13]'
                        : status === 'ok'
                          ? 'text-[#1E6B47]'
                          : 'text-[#707873]';

                  return (
                    <article
                      key={project.id}
                      draggable
                      onDragStart={(e) => handleCardDragStart(e, project)}
                      onDragEnd={handleCardDragEnd}
                      onClick={() => {
                        if (suppressClickRef.current) return;
                        onSelectProject(project);
                      }}
                      className={`cursor-grab active:cursor-grabbing p-4 transition-all duration-150 ${
                        isBeingDragged ? 'opacity-45' : 'opacity-100'
                      } ${
                        isSelected
                          ? 'bg-[#F3F1EC]'
                          : 'bg-white hover:bg-[#FCFBFA]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2">
                          <GripVertical
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A3AAA5]"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <h4 className="truncate font-display text-sm font-semibold text-[#181E1B]">
                              {project.projectName}
                            </h4>
                            <p className="mt-0.5 truncate font-mono text-xs text-[#434B46]">
                              {project.domain}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
                            project.renewalCostDkk !== null
                              ? 'font-medium text-[#181E1B]'
                              : 'text-[#8B928D]'
                          }`}
                        >
                          {formatDkk(project.renewalCostDkk)}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#636B66]">
                        <span>{project.ownership}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.hostingProduct}</span>
                      </div>

                      <div className="mt-3 border-t border-[#EFECE5] pt-2.5">
                        {status === 'unset' ? (
                          <div className="text-xs text-[#707873]">
                            Intro-udløb: {UNSET_LABEL}
                          </div>
                        ) : (
                          <div
                            className={`flex items-center gap-1.5 text-xs font-semibold ${statusColorClass}`}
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
                            <span>{statusLabel}</span>
                            <span aria-hidden="true" className="text-[#A3AAA5]">
                              ·
                            </span>
                            <span className="font-mono font-normal tabular-nums">
                              {formatDaysRemaining(days)}
                            </span>
                          </div>
                        )}
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#636B66] tabular-nums">
                          <span>
                            Udløb: {formatDanishDate(project.introExpiryDate)}
                          </span>
                          <span
                            className={
                              checklist.isComplete
                                ? 'font-mono text-[#1E6B47]'
                                : 'font-mono text-[#636B66]'
                            }
                          >
                            DNS {checklist.completed}/{checklist.total}
                          </span>
                        </div>
                      </div>

                      <div
                        className="mt-3 flex items-center justify-between gap-2 border-t border-[#EFECE5] pt-2.5"
                        onClick={(e) => e.stopPropagation()}
                        onDragStart={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Skift stadie for ${project.projectName}`}
                          value={project.stage}
                          onChange={(e) =>
                            onChangeStage(
                              project.id,
                              e.target.value as ProjectStage,
                            )
                          }
                          className="h-7 rounded border border-[#DCD7CC] bg-[#FAF9F6] px-2 text-[11px] font-medium text-[#181E1B] focus:border-[#234237] focus:bg-white focus:outline-none"
                        >
                          {PROJECT_STAGES.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1.5">
                          {liveHref && (
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Åbn ${project.domain}`}
                              className="rounded p-1 text-[#545C57] hover:bg-[#EFECE5] hover:text-[#181E1B]"
                            >
                              <ExternalLink
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                          {repoHref && (
                            <a
                              href={repoHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Åbn repository for ${project.projectName}`}
                              className="rounded p-1 text-[#545C57] hover:bg-[#EFECE5] hover:text-[#181E1B]"
                            >
                              <GitBranch
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
