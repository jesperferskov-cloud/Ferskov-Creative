import { Plus } from 'lucide-react';
import { ActiveSection } from '../types/project';

interface TopBarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  onOpenNewProject: () => void;
}

export function TopBar({
  activeSection,
  onSelectSection,
  onOpenNewProject,
}: TopBarProps) {
  const navItems: { id: ActiveSection; label: string }[] = [
    { id: 'registry', label: 'Projektregister' },
    { id: 'renewals', label: 'Næste 90 dage' },
    { id: 'dns', label: 'DNS-nedgradering' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E3DFD6] bg-[#F8F7F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('registry');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-baseline gap-2 whitespace-nowrap shrink-0"
        >
          <span className="font-display text-base font-bold tracking-[-0.02em] text-[#181E1B]">
            Ferskov Creative
          </span>
          <span aria-hidden="true" className="text-[#C7C1B5]">
            /
          </span>
          <span className="text-xs font-medium text-[#545C57]">
            Kontrolcenter
          </span>
        </a>

        <nav
          aria-label="Hovednavigation"
          className="hidden md:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#181E1B]'
                    : 'text-[#545C57] hover:text-[#181E1B]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#234237]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenNewProject}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#234237] px-3.5 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#1A332A] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nyt projekt</span>
          </button>
        </div>
      </div>
    </header>
  );
}
