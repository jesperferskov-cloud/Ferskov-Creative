import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  tone: 'success' | 'error';
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm"
    >
      <div
        className={`flex items-center gap-2.5 border px-4 py-3 text-xs font-medium shadow-md ${
          isError
            ? 'border-[#B43425]/40 bg-[#FDF5F4] text-[#B43425]'
            : 'border-[#234237]/30 bg-white text-[#181E1B]'
        }`}
      >
        {isError ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#B43425]" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E6B47]" aria-hidden="true" />
        )}
        <span>{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Luk besked"
          className="ml-1 rounded p-0.5 text-[#636B66] hover:text-[#181E1B]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
