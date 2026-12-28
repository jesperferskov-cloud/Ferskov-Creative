import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Trash2,
  X,
} from 'lucide-react';
import {
  HOSTING_PRODUCTS,
  HostingProduct,
  PROJECT_CATEGORIES,
  PROJECT_OWNERSHIPS,
  PROJECT_STAGES,
  ProjectCategory,
  ProjectOwnership,
  ProjectRecord,
  ProjectStage,
} from '../types/project';
import {
  createEmptyProject,
  formatDaysRemaining,
  formatDkk,
  getChecklistProgress,
  getDaysRemaining,
  getExpiryStatus,
  getExpiryStatusLabel,
  sanitizeExternalUrl,
} from '../utils/domainLifecycle';

interface ProjectInspectorDrawerProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  project: ProjectRecord | null;
  onClose: () => void;
  onSave: (project: ProjectRecord, isNew: boolean) => void;
  onDelete: (projectId: string) => void;
}

export function ProjectInspectorDrawer({
  isOpen,
  mode,
  project,
  onClose,
  onSave,
  onDelete,
}: ProjectInspectorDrawerProps) {
  const [draft, setDraft] = useState<ProjectRecord>(() => createEmptyProject());
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(project ? { ...project, dnsChecklist: { ...project.dnsChecklist } } : createEmptyProject());
      setValidationError(null);
      setConfirmDelete(false);
      window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 40);
    }
  }, [isOpen, project]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const days = getDaysRemaining(draft.introExpiryDate);
  const expiryStatus = getExpiryStatus(days);
  const expiryLabel = getExpiryStatusLabel(expiryStatus);
  const checklistProgress = getChecklistProgress(draft.dnsChecklist);
  const liveHref = sanitizeExternalUrl(draft.liveUrl);
  const repoHref = sanitizeExternalUrl(draft.repoUrl);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedName = draft.projectName.trim();
    const cleanedDomain = draft.domain.trim();

    if (!cleanedName) {
      setValidationError('Angiv et projektnavn.');
      nameInputRef.current?.focus();
      return;
    }
    if (!cleanedDomain) {
      setValidationError('Angiv et domæne (fx eksempel.dk).');
      return;
    }

    onSave(
      {
        ...draft,
        projectName: cleanedName,
        domain: cleanedDomain.replace(/^https?:\/\//i, '').replace(/\/+$/, ''),
        registrar: draft.registrar.trim() || 'Simply.com',
        renewalCostDkk:
          draft.renewalCostDkk !== null &&
          Number.isFinite(draft.renewalCostDkk)
            ? Math.max(0, Math.round(draft.renewalCostDkk))
            : null,
        repoUrl: draft.repoUrl.trim(),
        liveUrl: draft.liveUrl.trim(),
        updatedAt: new Date().toISOString(),
      },
      mode === 'create',
    );
  };

  const statusTone =
    expiryStatus === 'expired'
      ? 'text-[#B43425] border-[#B43425]/30 bg-[#FDF5F4]'
      : expiryStatus === 'warning'
        ? 'text-[#9A5B13] border-[#9A5B13]/30 bg-[#FDF9F1]'
        : expiryStatus === 'ok'
          ? 'text-[#1E6B47] border-[#1E6B47]/25 bg-[#F4F9F6]'
          : 'text-[#545C57] border-[#E3DFD6] bg-[#FAF9F6]';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#181E1B]/35 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#E3DFD6] bg-white shadow-xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E3DFD6] bg-[#FAF9F6] px-6 py-4">
          <div className="min-w-0">
            <h2
              id="drawer-title"
              className="font-display text-base font-semibold text-[#181E1B]"
            >
              {mode === 'create'
                ? 'Opret nyt projekt'
                : draft.projectName || 'Redigér projekt'}
            </h2>
            <p className="mt-0.5 text-xs text-[#636B66]">
              {mode === 'create'
                ? 'Tilføj domæne, hostingprodukt, intro-udløb og DNS-tjekliste.'
                : draft.domain}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Luk vindue"
            className="rounded-md p-1.5 text-[#545C57] transition-colors hover:bg-[#EFECE5] hover:text-[#181E1B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="project-inspector-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5"
        >
          {validationError && (
            <div
              role="alert"
              className="mb-4 border border-[#B43425]/40 bg-[#FDF5F4] px-3.5 py-2.5 text-xs font-medium text-[#B43425]"
            >
              {validationError}
            </div>
          )}

          {/* Live Expiry Summary Strip */}
          <div
            className={`mb-5 flex flex-wrap items-center justify-between gap-2 border px-3.5 py-2.5 text-xs ${statusTone}`}
          >
            <div className="inline-flex items-center gap-1.5 font-semibold">
              {expiryStatus === 'expired' && (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {expiryStatus === 'warning' && (
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {expiryStatus === 'ok' && (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {expiryStatus === 'unset'
                  ? 'Intro-udløb: Ikke angivet'
                  : expiryLabel}
              </span>
            </div>
            <span className="font-mono tabular-nums">
              {expiryStatus === 'unset'
                ? draft.renewalCostDkk !== null
                  ? `${formatDkk(draft.renewalCostDkk)}/år`
                  : 'Fornyelse: Ikke angivet'
                : `${formatDaysRemaining(days)} · ${
                    draft.renewalCostDkk !== null
                      ? `${formatDkk(draft.renewalCostDkk)}/år`
                      : 'Pris ikke angivet'
                  }`}
            </span>
          </div>

          <div className="space-y-6">
            {/* Section 1: Identity */}
            <fieldset className="space-y-3.5">
              <legend className="font-display text-xs font-semibold text-[#545C57]">
                Identitet & placering
              </legend>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="field-projectName"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Projektnavn *
                  </label>
                  <input
                    ref={nameInputRef}
                    id="field-projectName"
                    type="text"
                    required
                    value={draft.projectName}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        projectName: e.target.value,
                      }))
                    }
                    placeholder="Fx Bygningsdrone"
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-3 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-domain"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Domæne *
                  </label>
                  <input
                    id="field-domain"
                    type="text"
                    required
                    value={draft.domain}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, domain: e.target.value }))
                    }
                    placeholder="fx bygningsdrone.dk"
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-3 font-mono text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="field-ownership"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Ejerskab
                  </label>
                  <select
                    id="field-ownership"
                    value={draft.ownership}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ownership: e.target.value as ProjectOwnership,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-2.5 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  >
                    {PROJECT_OWNERSHIPS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="field-stage"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Livscyklusstadie
                  </label>
                  <select
                    id="field-stage"
                    value={draft.stage}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        stage: e.target.value as ProjectStage,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-2.5 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  >
                    {PROJECT_STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="field-category"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Type
                  </label>
                  <select
                    id="field-category"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        category: e.target.value as ProjectCategory,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-2.5 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  >
                    {PROJECT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </fieldset>

            {/* Section 2: Domain & Hosting Lifecycle */}
            <fieldset className="space-y-3.5 border-t border-[#EFECE5] pt-5">
              <legend className="font-display text-xs font-semibold text-[#545C57]">
                Domæne, hosting & fornyelse
              </legend>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="field-registrar"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Udbyder / Registrar
                  </label>
                  <input
                    id="field-registrar"
                    type="text"
                    value={draft.registrar}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        registrar: e.target.value,
                      }))
                    }
                    placeholder="Simply.com"
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-3 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-hostingProduct"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Hostingprodukt
                  </label>
                  <select
                    id="field-hostingProduct"
                    value={draft.hostingProduct}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        hostingProduct: e.target.value as HostingProduct,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-2.5 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  >
                    {HOSTING_PRODUCTS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="field-purchaseDate"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Købsdato
                  </label>
                  <input
                    id="field-purchaseDate"
                    type="date"
                    value={draft.domainPurchaseDate}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        domainPurchaseDate: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-2.5 font-mono text-xs text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-introExpiry"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Intro-udløb
                  </label>
                  <input
                    id="field-introExpiry"
                    type="date"
                    value={draft.introExpiryDate}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        introExpiryDate: e.target.value,
                      }))
                    }
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-2.5 font-mono text-xs text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="field-renewalCost"
                    className="mb-1 block text-xs font-medium text-[#181E1B]"
                  >
                    Fornyelse (DKK)
                  </label>
                  <input
                    id="field-renewalCost"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Ikke angivet"
                    value={draft.renewalCostDkk === null ? '' : draft.renewalCostDkk}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      setDraft((prev) => ({
                        ...prev,
                        renewalCostDkk: raw === '' ? null : Math.max(0, Number(raw) || 0),
                      }));
                    }}
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-3 font-mono text-sm text-[#181E1B] placeholder:font-sans placeholder:text-xs placeholder:text-[#8B928D] tabular-nums focus:border-[#234237] focus:outline-none"
                  />
                </div>
              </div>
            </fieldset>

            {/* Section 3: DNS Downgrade Checklist */}
            <fieldset className="space-y-3 border-t border-[#EFECE5] pt-5">
              <div className="flex items-center justify-between gap-2">
                <legend className="font-display text-xs font-semibold text-[#545C57]">
                  Klar til DNS-nedgradering
                </legend>
                <span className="font-mono text-xs text-[#545C57] tabular-nums">
                  {checklistProgress.completed}/{checklistProgress.total} udført
                </span>
              </div>

              <div className="divide-y divide-[#EFECE5] border border-[#E3DFD6] bg-[#FAF9F6]">
                <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={draft.dnsChecklist.backupFiles}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        dnsChecklist: {
                          ...prev.dnsChecklist,
                          backupFiles: e.target.checked,
                        },
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#CFC9BC] accent-[#234237]"
                  />
                  <div>
                    <span className="block text-sm text-[#181E1B]">
                      Sikkerhedskopi af filer og database
                    </span>
                    <span className="block text-xs text-[#636B66]">
                      Gem lokal backup før webhotel nedlægges.
                    </span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={draft.dnsChecklist.verifyDnsRecords}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        dnsChecklist: {
                          ...prev.dnsChecklist,
                          verifyDnsRecords: e.target.checked,
                        },
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#CFC9BC] accent-[#234237]"
                  />
                  <div>
                    <span className="block text-sm text-[#181E1B]">
                      Verificér at MX / TXT / DKIM er urørte
                    </span>
                    <span className="block text-xs text-[#636B66]">
                      Sikrer at e-mail og domæneverificering fortsætter uden afbrydelse.
                    </span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5">
                  <input
                    type="checkbox"
                    checked={draft.dnsChecklist.switchToDnsProduct}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        dnsChecklist: {
                          ...prev.dnsChecklist,
                          switchToDnsProduct: e.target.checked,
                        },
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#CFC9BC] accent-[#234237]"
                  />
                  <div>
                    <span className="block text-sm text-[#181E1B]">
                      Skift produkt til DNS Service hos udbyder
                    </span>
                    <span className="block text-xs text-[#636B66]">
                      Bekræft nedgradering i kontrolpanelet hos Simply.com.
                    </span>
                  </div>
                </label>
              </div>

              {draft.hostingProduct === 'Basic Suite' &&
                checklistProgress.isComplete && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        hostingProduct: 'DNS Service',
                        renewalCostDkk:
                          prev.renewalCostDkk !== null && prev.renewalCostDkk > 150
                            ? 99
                            : prev.renewalCostDkk,
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#234237]/30 bg-[#F4F9F6] px-3 py-1.5 text-xs font-medium text-[#234237] hover:bg-[#E7F2EC]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Opdatér produkt til DNS Service</span>
                  </button>
                )}
            </fieldset>

            {/* Section 4: Links & Notes */}
            <fieldset className="space-y-3.5 border-t border-[#EFECE5] pt-5">
              <legend className="font-display text-xs font-semibold text-[#545C57]">
                Links & noter
              </legend>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="field-liveUrl"
                      className="text-xs font-medium text-[#181E1B]"
                    >
                      Live URL
                    </label>
                    {liveHref && (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#234237] hover:underline"
                      >
                        <span>Åbn</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <input
                    id="field-liveUrl"
                    type="url"
                    value={draft.liveUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, liveUrl: e.target.value }))
                    }
                    placeholder="https://eksempel.dk"
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-3 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="field-repoUrl"
                      className="text-xs font-medium text-[#181E1B]"
                    >
                      Git Repository
                    </label>
                    {repoHref && (
                      <a
                        href={repoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#234237] hover:underline"
                      >
                        <span>Repo</span>
                        <GitBranch className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <input
                    id="field-repoUrl"
                    type="url"
                    value={draft.repoUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, repoUrl: e.target.value }))
                    }
                    placeholder="https://github.com/..."
                    className="h-9 w-full rounded-md border border-[#DCD7CC] bg-white px-3 text-sm text-[#181E1B] focus:border-[#234237] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="field-notes"
                  className="mb-1 block text-xs font-medium text-[#181E1B]"
                >
                  Noter & beslutninger
                </label>
                <textarea
                  id="field-notes"
                  rows={4}
                  value={draft.notes}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Noter om DNS-records, hostingopsætning, økonomi eller næste skridt..."
                  className="w-full rounded-md border border-[#DCD7CC] bg-white p-3 text-sm leading-relaxed text-[#181E1B] focus:border-[#234237] focus:outline-none"
                />
              </div>
            </fieldset>
          </div>
        </form>

        {/* Drawer Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#E3DFD6] bg-[#FAF9F6] px-6 py-3.5">
          <div>
            {mode === 'edit' &&
              (confirmDelete ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs font-medium text-[#B43425]">
                    Slet projektet?
                  </span>
                  <button
                    type="button"
                    onClick={() => onDelete(draft.id)}
                    className="rounded-md bg-[#B43425] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#93281C]"
                  >
                    Bekræft
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-[#545C57] hover:text-[#181E1B]"
                  >
                    Annullér
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#B43425] transition-colors hover:bg-[#FDF5F4]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Slet</span>
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#DCD7CC] bg-white px-4 py-2 text-xs font-medium text-[#181E1B] transition-colors hover:bg-[#F3F1EC]"
            >
              Annullér
            </button>
            <button
              type="submit"
              form="project-inspector-form"
              className="rounded-md bg-[#234237] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1A332A]"
            >
              {mode === 'create' ? 'Opret projekt' : 'Gem ændringer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
