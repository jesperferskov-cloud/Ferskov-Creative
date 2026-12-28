import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { DnsDowngradeChecklist, ProjectRecord } from '../types/project';
import {
  formatDanishDate,
  formatDaysRemaining,
  formatDkk,
  getChecklistProgress,
  getDaysRemaining,
} from '../utils/domainLifecycle';

interface DnsChecklistOverviewProps {
  projects: ProjectRecord[];
  onToggleChecklistItem: (
    projectId: string,
    key: keyof DnsDowngradeChecklist,
  ) => void;
  onCompleteDowngradeToDns: (projectId: string) => void;
  onSelectProject: (project: ProjectRecord) => void;
}

const CHECKLIST_LABELS: {
  key: keyof DnsDowngradeChecklist;
  title: string;
  helper: string;
}[] = [
  {
    key: 'backupFiles',
    title: 'Backup af filer og evt. database',
    helper: 'Hent fuld kopi fra webhotel før nedgradering.',
  },
  {
    key: 'verifyDnsRecords',
    title: 'Kontrollér at MX / TXT / DKIM er urørte',
    helper: 'Sikr uafbrudt e-maillevering og SPF/DMARC.',
  },
  {
    key: 'switchToDnsProduct',
    title: 'Skift produkt til DNS Service hos udbyder',
    helper: 'Reducer årlig fornyelse hos Simply.com.',
  },
];

export function DnsChecklistOverview({
  projects,
  onToggleChecklistItem,
  onCompleteDowngradeToDns,
  onSelectProject,
}: DnsChecklistOverviewProps) {
  const sorted = [...projects].sort((a, b) => {
    const aBasic = a.hostingProduct === 'Basic Suite' ? 0 : 1;
    const bBasic = b.hostingProduct === 'Basic Suite' ? 0 : 1;
    if (aBasic !== bBasic) return aBasic - bBasic;
    const aDays = getDaysRemaining(a.introExpiryDate);
    const bDays = getDaysRemaining(b.introExpiryDate);
    if (aDays === null && bDays === null) {
      return a.projectName.localeCompare(b.projectName, 'da');
    }
    if (aDays === null) return 1;
    if (bDays === null) return -1;
    return aDays - bDays;
  });

  const pendingBasicCount = projects.filter(
    (p) => p.hostingProduct === 'Basic Suite',
  ).length;

  return (
    <section aria-labelledby="dns-overview-heading" className="space-y-4">
      <div className="border border-[#E3DFD6] bg-white px-5 py-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2
              id="dns-overview-heading"
              className="font-display text-base font-semibold text-[#181E1B]"
            >
              Klar til DNS-nedgradering
            </h2>
            <p className="mt-0.5 text-sm text-[#545C57]">
              Gennemgå de tre faste kontrolpunkter før et domæne skiftes fra
              webhotel til ren DNS Service.
            </p>
          </div>
          <span className="font-mono text-xs text-[#545C57] tabular-nums whitespace-nowrap">
            {pendingBasicCount} på Basic Suite
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {sorted.map((project) => {
          const progress = getChecklistProgress(project.dnsChecklist);
          const days = getDaysRemaining(project.introExpiryDate);
          const isBasicSuite = project.hostingProduct === 'Basic Suite';

          return (
            <article
              key={project.id}
              className="flex flex-col justify-between border border-[#E3DFD6] bg-white"
            >
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-[#EFECE5] px-5 py-3.5">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="text-left font-display text-sm font-semibold text-[#181E1B] hover:text-[#234237]"
                    >
                      {project.projectName}
                    </button>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-[#636B66]">
                      <span className="font-mono text-[#434B46]">
                        {project.domain}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{project.hostingProduct}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDkk(project.renewalCostDkk)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        progress.isComplete
                          ? 'text-[#1E6B47]'
                          : 'text-[#545C57]'
                      }`}
                    >
                      {progress.completed}/{progress.total}
                    </span>
                    <div className="mt-0.5 font-mono text-[11px] text-[#707873] tabular-nums">
                      {days === null
                        ? 'Udløb: Ikke angivet'
                        : `${formatDanishDate(project.introExpiryDate)} (${formatDaysRemaining(days)})`}
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-[#EFECE5] px-5 py-1">
                  {CHECKLIST_LABELS.map((item) => {
                    const checked = project.dnsChecklist[item.key];
                    return (
                      <label
                        key={item.key}
                        className="flex cursor-pointer items-start gap-3 py-3"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            onToggleChecklistItem(project.id, item.key)
                          }
                          className="mt-0.5 h-4 w-4 rounded border-[#CFC9BC] text-[#234237] accent-[#234237]"
                        />
                        <div className="min-w-0">
                          <span
                            className={`block text-sm ${
                              checked
                                ? 'text-[#636B66] line-through'
                                : 'text-[#181E1B]'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="block text-xs text-[#707873]">
                            {item.helper}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[#EFECE5] bg-[#FAF9F6] px-5 py-3">
                {isBasicSuite && progress.isComplete ? (
                  <button
                    type="button"
                    onClick={() => onCompleteDowngradeToDns(project.id)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#234237] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1A332A]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Skift til DNS Service</span>
                  </button>
                ) : (
                  <span className="text-xs text-[#636B66]">
                    {isBasicSuite
                      ? 'Fuldfør alle 3 punkter før produktskift'
                      : `Kører allerede på ${project.hostingProduct}`}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#234237] hover:underline"
                >
                  <span>Åbn detaljer</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
