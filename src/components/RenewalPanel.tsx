import { AlertTriangle, CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { ProjectRecord } from '../types/project';
import {
  formatDanishDate,
  formatDaysRemaining,
  formatDkk,
  getChecklistProgress,
  getDaysRemaining,
  getExpiryStatus,
  sumRenewalCosts,
} from '../utils/domainLifecycle';

interface RenewalPanelProps {
  projects: ProjectRecord[];
  onSelectProject: (project: ProjectRecord) => void;
  focusMode?: boolean;
}

export function RenewalPanel({
  projects,
  onSelectProject,
  focusMode = false,
}: RenewalPanelProps) {
  const upcoming = projects
    .map((project) => ({
      project,
      days: getDaysRemaining(project.introExpiryDate),
    }))
    .filter(
      (item): item is { project: ProjectRecord; days: number } =>
        item.days !== null && item.days <= 90,
    )
    .sort((a, b) => a.days - b.days);

  const missingExpiryCount = projects.filter(
    (p) => getDaysRemaining(p.introExpiryDate) === null,
  ).length;

  const costSummary = sumRenewalCosts(upcoming.map((item) => item.project));

  const basicSuiteCandidates = upcoming.filter(
    (item) =>
      item.project.hostingProduct === 'Basic Suite' &&
      item.project.renewalCostDkk !== null,
  );

  const estimatedDnsSavings = basicSuiteCandidates.reduce(
    (sum, item) => sum + Math.max(0, (item.project.renewalCostDkk ?? 0) - 99),
    0,
  );

  return (
    <section
      id="renewals-section"
      aria-labelledby="renewals-heading"
      className="border border-[#E3DFD6] bg-white"
    >
      <div className="flex flex-col gap-2 border-b border-[#E3DFD6] bg-[#F3F1EC] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="renewals-heading"
            className="font-display text-sm font-semibold text-[#181E1B]"
          >
            Fornyelser — Næste 90 dage
          </h2>
          <p className="mt-0.5 text-xs text-[#545C57]">
            Overskredne og kommende intro-udløb sorteret efter frist
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
          <span className="text-[#545C57]">
            {upcoming.length} {upcoming.length === 1 ? 'domæne' : 'domæner'}
            {costSummary.pricedCount > 0 && (
              <>
                {' '}
                ·{' '}
                <strong className="font-mono font-semibold text-[#181E1B]">
                  {formatDkk(costSummary.total)}
                </strong>
              </>
            )}
          </span>
          {estimatedDnsSavings > 0 && (
            <span className="text-[#234237]">
              Mulig besparelse ved DNS Service:{' '}
              <strong className="font-mono font-semibold">
                ca. {formatDkk(estimatedDnsSavings)}
              </strong>
            </span>
          )}
        </div>
      </div>

      {upcoming.length === 0 ? (
        <div className="px-5 py-8 text-sm text-[#545C57]">
          <p>Ingen domæner har registreret intro-udløb inden for de næste 90 dage.</p>
          {missingExpiryCount > 0 && (
            <p className="mt-1 text-xs text-[#707873]">
              {missingExpiryCount}{' '}
              {missingExpiryCount === 1 ? 'domæne mangler' : 'domæner mangler'}{' '}
              udløbsdato (Ikke angivet) — klik på et domæne i registeret for at
              udfylde dato og fornyelsespris fra Simply.com.
            </p>
          )}
        </div>
      ) : (
        <ul
          className={`divide-y divide-[#EFECE5] ${
            focusMode ? '' : 'grid grid-cols-1 lg:grid-cols-2 lg:divide-y-0'
          }`}
        >
          {upcoming.map(({ project, days }, index) => {
            const status = getExpiryStatus(days);
            const checklist = getChecklistProgress(project.dnsChecklist);
            const isBasicSuite = project.hostingProduct === 'Basic Suite';

            const statusColorClass =
              status === 'expired'
                ? 'text-[#B43425]'
                : status === 'warning'
                  ? 'text-[#9A5B13]'
                  : 'text-[#1E6B47]';

            return (
              <li
                key={project.id}
                className={
                  !focusMode
                    ? `border-b border-[#EFECE5] ${
                        index % 2 === 1 ? 'lg:border-l lg:border-[#EFECE5]' : ''
                      }`
                    : ''
                }
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  className="group flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors duration-150 hover:bg-[#FAF9F6]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-medium text-sm text-[#181E1B]">
                        {project.projectName}
                      </span>
                      <span className="font-mono text-xs text-[#545C57]">
                        {project.domain}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#636B66]">
                      <span>{project.registrar}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.hostingProduct}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        DNS-tjek {checklist.completed}/{checklist.total}
                      </span>
                      {isBasicSuite && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#234237]">
                            Kandidat til DNS-nedgradering
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div
                        className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${statusColorClass}`}
                      >
                        {status === 'expired' && (
                          <AlertTriangle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        {status === 'warning' && (
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {status === 'ok' && (
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        <span>{formatDaysRemaining(days)}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-[#545C57] tabular-nums">
                        {formatDanishDate(project.introExpiryDate)} ·{' '}
                        {formatDkk(project.renewalCostDkk)}
                      </div>
                    </div>

                    <ChevronRight
                      className="h-4 w-4 text-[#8B928D] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#181E1B]"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
