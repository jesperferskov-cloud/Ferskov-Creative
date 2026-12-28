import { ProjectRecord } from '../types/project';
import {
  formatDkk,
  getDaysRemaining,
  isDnsOnlyProduct,
  sumRenewalCosts,
} from '../utils/domainLifecycle';

export type QuickKpiFilter = 'all' | 'expiring30' | 'dnsOnly' | 'prodMvp';

interface KpiStripProps {
  projects: ProjectRecord[];
  activeQuickFilter: QuickKpiFilter;
  onSelectQuickFilter: (filter: QuickKpiFilter) => void;
}

export function KpiStrip({
  projects,
  activeQuickFilter,
  onSelectQuickFilter,
}: KpiStripProps) {
  const totalCount = projects.length;
  const privatCount = projects.filter((p) => p.ownership === 'Privat').length;
  const firmaCount = projects.filter((p) => p.ownership === 'Firma').length;

  const expiring30 = projects.filter((p) => {
    const days = getDaysRemaining(p.introExpiryDate);
    return days !== null && days <= 30;
  });
  const expiredCount = expiring30.filter((p) => {
    const days = getDaysRemaining(p.introExpiryDate);
    return days !== null && days < 0;
  }).length;
  const missingDateCount = projects.filter(
    (p) => getDaysRemaining(p.introExpiryDate) === null,
  ).length;
  const expiringSum = sumRenewalCosts(expiring30);

  const dnsOnlyCount = projects.filter((p) =>
    isDnsOnlyProduct(p.hostingProduct),
  ).length;
  const basicSuiteCount = projects.filter(
    (p) => p.hostingProduct === 'Basic Suite',
  ).length;

  const productionCount = projects.filter(
    (p) => p.stage === 'Produktion',
  ).length;
  const mvpBetaCount = projects.filter(
    (p) => p.stage === 'Alpha/Beta' || p.category === 'MVP',
  ).length;

  const expiringDetail =
    expiring30.length === 0
      ? missingDateCount > 0
        ? `${missingDateCount} uden angivet udløbsdato`
        : 'Ingen udløb inden for 30 dage'
      : expiredCount > 0
        ? `${expiredCount} overskredet${
            expiringSum.pricedCount > 0
              ? ` · ${formatDkk(expiringSum.total)}`
              : ''
          }`
        : expiringSum.pricedCount > 0
          ? `${formatDkk(expiringSum.total)} til fornyelse`
          : 'Fornyelsespris ikke angivet';

  const items: {
    id: QuickKpiFilter;
    label: string;
    value: string;
    detail: string;
    alert?: boolean;
  }[] = [
    {
      id: 'all',
      label: 'Projekter i alt',
      value: String(totalCount),
      detail: `${privatCount} privat · ${firmaCount} firma`,
    },
    {
      id: 'expiring30',
      label: 'Intro udløber ≤ 30 dage',
      value: String(expiring30.length),
      detail: expiringDetail,
      alert: expiring30.length > 0,
    },
    {
      id: 'dnsOnly',
      label: 'Kun DNS-domæner',
      value: String(dnsOnlyCount),
      detail: `${basicSuiteCount} på Basic Suite`,
    },
    {
      id: 'prodMvp',
      label: 'Produktion & MVP',
      value: `${productionCount} / ${mvpBetaCount}`,
      detail: `${productionCount} i produktion · ${mvpBetaCount} MVP/beta`,
    },
  ];

  return (
    <section aria-label="Nøgletal" className="border border-[#E3DFD6] bg-white">
      <div className="grid grid-cols-1 divide-y divide-[#E3DFD6] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {items.map((item, idx) => {
          const isSelected = activeQuickFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                onSelectQuickFilter(
                  isSelected && item.id !== 'all' ? 'all' : item.id,
                )
              }
              aria-pressed={isSelected}
              className={`group flex flex-col items-start justify-between px-5 py-4 text-left transition-colors duration-150 ${
                idx === 1 ? 'sm:border-l sm:border-[#E3DFD6] lg:border-l-0' : ''
              } ${
                idx >= 2 ? 'sm:border-t sm:border-[#E3DFD6] lg:border-t-0' : ''
              } ${
                idx === 3 ? 'sm:border-l sm:border-[#E3DFD6] lg:border-l-0' : ''
              } ${
                isSelected
                  ? 'bg-[#F3F1EC]'
                  : 'bg-white hover:bg-[#FAF9F6]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#545C57]">
                  {item.label}
                </span>
                {isSelected && item.id !== 'all' && (
                  <span className="text-[11px] font-medium text-[#234237]">
                    Aktivt filter
                  </span>
                )}
              </div>
              <div
                className={`mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums ${
                  item.alert ? 'text-[#9A5B13]' : 'text-[#181E1B]'
                }`}
              >
                {item.value}
              </div>
              <div className="mt-1 text-xs text-[#636B66] tabular-nums">
                {item.detail}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
