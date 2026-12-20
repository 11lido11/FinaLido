import {
  Archive,
  BookOpen,
  Compass,
  Cpu,
  Home,
  Search,
  SlidersHorizontal,
  Timer,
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
  vaultCount?: number;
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
  vaultCount = 0,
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
      label: 'الرئيسية',
      desc: 'ملخص التقدم والأدوات',
      icon: Home,
      active: activeRoute.name === 'home',
      action: () => onNavigate({ name: 'home' }),
    },
    {
      label: 'المواد',
      desc: 'الشرح والمحاضرات',
      icon: BookOpen,
      active: activeRoute.name === 'subject' || activeRoute.name === 'lesson',
      action: () => onSubjectsClick(),
    },
    {
      label: 'المختبر',
      desc: "تحويل أنظمة و Huffman",
      icon: Cpu,
      active: activeRoute.name === 'lab',
      action: () => onNavigate({ name: 'lab', tab: 'converter' }),
    },
    {
      label: 'الامتحان',
      desc: 'محاكي بوقت وتقرير',
      icon: Timer,
      active: activeRoute.name === 'exam',
      action: () => onNavigate({ name: 'exam' }),
    },
    {
      label: 'الغلطات',
      desc: vaultCount > 0 ? `${vaultCount} سؤال للمراجعة` : 'كراسة المراجعة السريعة',
      icon: Archive,
      active: activeRoute.name === 'mistakes',
      action: () => onNavigate({ name: 'mistakes' }),
    },
    {
      label: 'استكشاف',
      desc: 'كل القوانين والملخصات',
      icon: Compass,
      active: activeRoute.name === 'explore',
      action: () => onNavigate({ name: 'explore' }),
    },
  ];

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-[#070B14]/82 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="قائمة التنقل"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <div className="relative animate-sheet-enter rounded-t-2xl border-t border-x border-white/[0.1] bg-[#0F1624] p-5 pt-7 pb-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div
            className="w-10 h-1 rounded-full bg-slate-400/35 mx-auto absolute left-1/2 -translate-x-1/2 top-2.5"
            aria-hidden="true"
          />
          <span className="text-xs font-bold text-[#94A3B8]">التنقل</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] cursor-pointer"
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
                className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  it.active
                    ? 'border-[#06B6D4]/45 bg-[#06B6D4]/14 text-[#F8FAFC]'
                    : 'border-white/[0.08] bg-[#070B14]/80 text-[#F8FAFC]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${it.active ? 'text-[#22D3EE]' : 'text-[#94A3B8]'}`}
                  aria-hidden="true"
                />
                <p className="text-sm font-bold">{it.label}</p>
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
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-white/[0.08] bg-[#070B14] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
            <span>بحث سريع</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-white/[0.08] bg-[#070B14] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
            <span>الإعدادات</span>
          </button>
        </div>
      </div>
    </div>
  );
}
