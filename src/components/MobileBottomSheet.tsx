import {
  BookOpen,
  Compass,
  Home,
  Search,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import type { RouteView } from '../engine/router';
import type { StudyMode } from '../types/progress';
import { ModeSwitch } from './ModeSwitch';

interface MobileBottomSheetProps {
  open: boolean;
  activeRoute: RouteView;
  studyMode: StudyMode;
  language: 'bilingual' | 'en';
  onClose: () => void;
  onNavigate: (route: RouteView) => void;
  onSubjectsClick: () => void;
  onModeChange: (mode: StudyMode) => void;
  onOpenCommandPalette: () => void;
  onOpenSettings: () => void;
}

export function MobileBottomSheet({
  open,
  activeRoute,
  studyMode,
  language,
  onClose,
  onNavigate,
  onSubjectsClick,
  onModeChange,
  onOpenCommandPalette,
  onOpenSettings,
}: MobileBottomSheetProps) {
  if (!open) return null;

  const items = [
    {
      label: 'Home',
      desc: 'Dashboard & overview',
      icon: Home,
      active: activeRoute.name === 'home',
      action: () => onNavigate({ name: 'home' }),
    },
    {
      label: 'Subjects',
      desc: 'Courses & modular syllabus',
      icon: BookOpen,
      active: activeRoute.name === 'subject' || activeRoute.name === 'lesson',
      action: () => onSubjectsClick(),
    },
    {
      label: 'Explore',
      desc: 'Formulas, errata & skills',
      icon: Compass,
      active: activeRoute.name === 'explore',
      action: () => onNavigate({ name: 'explore' }),
    },
    {
      label: 'Practice',
      desc: 'Smart quizzes & review',
      icon: Target,
      active: activeRoute.name === 'assessment',
      action: () => onNavigate({ name: 'assessment' }),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-[#0B0F19]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <div className="relative animate-sheet-enter rounded-t-2xl border-t border-x border-white/[0.1] bg-[#131A29] p-5 pt-7 pb-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="w-10 h-1 rounded-full bg-slate-400/35 mx-auto absolute left-1/2 -translate-x-1/2 top-2.5" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#94A3B8]">Navigation</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation sheet"
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-slate-800/70 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode switch inside bottom sheet */}
        <div className="flex justify-center">
          <ModeSwitch mode={studyMode} onChange={onModeChange} language={language} compact />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <button
                key={it.label}
                type="button"
                onClick={() => {
                  it.action();
                  onClose();
                }}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  it.active
                    ? 'border-[#3B82F6]/45 bg-[#3B82F6]/15 text-[#F8FAFC]'
                    : 'border-white/[0.08] bg-[#0B0F19]/80 text-[#F8FAFC]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${it.active ? 'text-[#60A5FA]' : 'text-[#94A3B8]'}`}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold">{it.label}</p>
                <p className="text-[11px] text-[#94A3B8] leading-snug">{it.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCommandPalette();
            }}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F19] text-xs font-medium text-[#F8FAFC] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
            <span>Quick Search</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F19] text-xs font-medium text-[#F8FAFC] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
}
