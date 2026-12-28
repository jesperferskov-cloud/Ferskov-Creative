import { useRef, useState } from 'react';
import {
  Download,
  LayoutGrid,
  RotateCcw,
  Search,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import {
  PROJECT_STAGES,
  ProjectOwnership,
  ProjectStage,
  ViewMode,
} from '../types/project';

interface FilterToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  ownershipFilter: 'Alle' | ProjectOwnership;
  onOwnershipChange: (value: 'Alle' | ProjectOwnership) => void;
  stageFilter: 'Alle' | ProjectStage;
  onStageChange: (value: 'Alle' | ProjectStage) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onResetSeed: () => void;
  filteredCount: number;
  totalCount: number;
}

export function FilterToolbar({
  searchQuery,
  onSearchChange,
  ownershipFilter,
  onOwnershipChange,
  stageFilter,
  onStageChange,
  viewMode,
  onViewModeChange,
  onExportJson,
  onImportJsonFile,
  onResetSeed,
  filteredCount,
  totalCount,
}: FilterToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const ownershipOptions: ('Alle' | ProjectOwnership)[] = [
    'Alle',
    'Privat',
    'Firma',
  ];

  return (
    <section
      aria-label="Søgning, filtre og dataværktøjer"
      className="flex flex-col gap-3 border border-[#E3DFD6] bg-white p-3.5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left group: Search + Ownership + Stage */}
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#636B66]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Søg projekt, domæne, produkt eller noter..."
              aria-label="Søg i projekter og domæner"
              className="h-9 w-full rounded-md border border-[#DCD7CC] bg-[#FAF9F6] pl-9 pr-8 text-sm text-[#181E1B] placeholder:text-[#707873] transition-colors duration-150 focus:border-[#234237] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Ryd søgefelt"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#636B66] hover:text-[#181E1B]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filtrér efter ejerskab"
            className="inline-flex items-center rounded-md bg-[#EFECE5] p-0.5 self-start"
          >
            {ownershipOptions.map((option) => {
              const active = ownershipFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onOwnershipChange(option)}
                  aria-pressed={active}
                  className={`rounded-[5px] px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#181E1B] shadow-[0_1px_2px_rgba(24,30,27,0.08)]'
                      : 'text-[#545C57] hover:text-[#181E1B]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="stage-filter" className="sr-only">
              Livscyklusstadie
            </label>
            <select
              id="stage-filter"
              value={stageFilter}
              onChange={(e) =>
                onStageChange(e.target.value as 'Alle' | ProjectStage)
              }
              className="h-9 rounded-md border border-[#DCD7CC] bg-[#FAF9F6] px-3 pr-7 text-xs font-medium text-[#181E1B] transition-colors duration-150 focus:border-[#234237] focus:bg-white focus:outline-none"
            >
              <option value="Alle">Alle stadier</option>
              {PROJECT_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right group: View toggle + JSON Export / Import / Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
          <div
            role="group"
            aria-label="Skift visning"
            className="inline-flex items-center rounded-md bg-[#EFECE5] p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                viewMode === 'table'
                  ? 'bg-white text-[#181E1B] shadow-[0_1px_2px_rgba(24,30,27,0.08)]'
                  : 'text-[#545C57] hover:text-[#181E1B]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tabel</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('pipeline')}
              aria-pressed={viewMode === 'pipeline'}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                viewMode === 'pipeline'
                  ? 'bg-white text-[#181E1B] shadow-[0_1px_2px_rgba(24,30,27,0.08)]'
                  : 'text-[#545C57] hover:text-[#181E1B]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pipeline</span>
            </button>
          </div>

          <div
            aria-hidden="true"
            className="hidden h-5 w-px bg-[#E3DFD6] sm:block"
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#DCD7CC] bg-white px-2.5 text-xs font-medium text-[#181E1B] transition-colors duration-150 hover:bg-[#F3F1EC] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[#545C57]" aria-hidden="true" />
              <span>Eksportér JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJsonFile(file);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#DCD7CC] bg-white px-2.5 text-xs font-medium text-[#181E1B] transition-colors duration-150 hover:bg-[#F3F1EC] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5 text-[#545C57]" aria-hidden="true" />
              <span>Importér</span>
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-1 rounded-md border border-[#B43425]/40 bg-[#FDF5F4] px-2 py-1">
                <span className="text-[11px] font-medium text-[#B43425] whitespace-nowrap">
                  Nulstil til Simply.com-liste?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetSeed();
                    setConfirmReset(false);
                  }}
                  className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-white bg-[#B43425] hover:bg-[#93281C] whitespace-nowrap"
                >
                  Ja
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded px-1.5 py-0.5 text-[11px] font-medium text-[#545C57] hover:text-[#181E1B] whitespace-nowrap"
                >
                  Nej
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                title="Nulstil til Simply.com-liste"
                aria-label="Nulstil til Simply.com-liste"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#DCD7CC] bg-white px-2.5 text-xs font-medium text-[#545C57] transition-colors duration-150 hover:bg-[#F3F1EC] hover:text-[#181E1B] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">Nulstil til Simply.com-liste</span>
                <span className="xl:hidden">Nulstil</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quiet count line */}
      <div className="flex items-center justify-between border-t border-[#EFECE5] pt-2 text-xs text-[#636B66]">
        <span className="tabular-nums">
          Viser {filteredCount} af {totalCount}{' '}
          {totalCount === 1 ? 'projekt' : 'projekter'}
        </span>
        <span className="hidden sm:inline">
          {viewMode === 'pipeline'
            ? 'Træk et kort mellem kolonner for at skifte stadie, eller klik for at redigere detaljer'
            : 'Klik på en række for at udfylde datoer, priser og DNS-tjekliste'}
        </span>
      </div>
    </section>
  );
}
