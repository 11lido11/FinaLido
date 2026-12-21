import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Compass,
  FileCode2,
  FlaskConical,
  Globe,
  NotebookPen,
  Search,
  Sigma,
  Sparkles,
  Target,
  Timer,
  X,
} from 'lucide-react';
import {
  getAllErrata,
  getAllFormulas,
  getCatalogSubjects,
  getOrderedLessons,
} from '../data/registry';
import { getAllSubjectGroups } from '../data/subjectGroups';
import type { RouteView } from '../engine/router';
import { getWeakSkillIds } from '../engine/assessmentEngine';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';
import type { StudentProgress } from '../types/progress';

interface CommandPaletteProps {
  open: boolean;
  progress: StudentProgress;
  onClose: () => void;
  onNavigate: (route: RouteView) => void;
  onOpenSettings: () => void;
  onOpenCreator?: () => void;
}

interface PaletteEntry {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  searchExtra?: string;
  titleDir?: 'ltr' | 'rtl';
  icon: 'action' | 'schedule' | 'exam' | 'vault' | 'lab' | 'subject' | 'lesson' | 'formula' | 'errata' | 'skill' | 'lang' | 'creator';
  onSelect: () => void;
}

export function CommandPalette({
  open,
  progress,
  onClose,
  onNavigate,
  onOpenSettings,
  onOpenCreator,
}: CommandPaletteProps) {
  const { lang, isRTL, toggleLang, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { rendered, closing } = useAnimatedMount(open, 180);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const subjects = getCatalogSubjects();
    const groups = getAllSubjectGroups();
    const weakCount = getWeakSkillIds(progress).length;
    const gActions = t.palette.groupActions;
    const gSubjects = t.palette.groupSubjects;
    const gLectures = t.palette.groupLectures;
    const gSkills = t.palette.groupSkills;
    const gFormulas = isRTL ? 'القوانين' : 'Formulas';
    const gErrata = isRTL ? 'أخطاء السلايدات' : 'Slide Errata';

    const list: PaletteEntry[] = [
      {
        id: 'act-schedule',
        group: gActions,
        title: t.palette.actionSchedule,
        subtitle: t.quickTools.scheduleDesc,
        searchExtra: 'schedule finals timetable dates countdown math physics programming جدول الامتحانات',
        icon: 'schedule',
        onSelect: () => onNavigate({ name: 'schedule' }),
      },
      {
        id: 'act-exam',
        group: gActions,
        title: t.palette.actionExam,
        subtitle: t.quickTools.examDesc,
        searchExtra: 'exam simulator timer mock امتحان محاكي',
        icon: 'exam',
        onSelect: () => onNavigate({ name: 'exam' }),
      },
      {
        id: 'act-vault',
        group: gActions,
        title: t.palette.actionMistakes,
        subtitle: t.quickTools.mistakesDesc,
        searchExtra: 'mistake vault review errors wrong غلطات بنك',
        icon: 'vault',
        onSelect: () => onNavigate({ name: 'mistakes' }),
      },
      {
        id: 'act-lab',
        group: gActions,
        title: t.palette.actionLab,
        subtitle: t.quickTools.labDesc,
        searchExtra: 'lab computing tech base binary hex huffman entropy complement مختبر',
        icon: 'lab',
        onSelect: () => onNavigate({ name: 'lab' }),
      },
      {
        id: 'act-explore',
        group: gActions,
        title: t.nav.explore,
        subtitle: t.explore.subtitle,
        searchExtra: 'explore library formulas errata skills استكشاف',
        icon: 'action',
        onSelect: () => onNavigate({ name: 'explore' }),
      },
      {
        id: 'act-assessment',
        group: gActions,
        title: t.palette.actionAssessment,
        subtitle: t.assessment.subtitle,
        searchExtra: 'quiz assessment smart practice كويز تقييم',
        icon: 'action',
        onSelect: () => onNavigate({ name: 'assessment' }),
      },
      {
        id: 'act-lang',
        group: gActions,
        title: t.palette.actionToggleLang,
        subtitle: lang === 'ar' ? 'Switch interface to English (LTR)' : 'تبديل الواجهة للعربية (RTL)',
        searchExtra: 'language arabic english ar en لغة عربي إنجليزي',
        icon: 'lang',
        onSelect: () => toggleLang(),
      },
      {
        id: 'act-settings',
        group: gActions,
        title: t.palette.actionSettings,
        subtitle: t.settings.backupDesc,
        searchExtra: 'settings backup export import reset sound language إعدادات',
        icon: 'action',
        onSelect: () => onOpenSettings(),
      },
    ];

    if (onOpenCreator) {
      list.push({
        id: 'act-creator',
        group: gActions,
        title: t.palette.actionCreator,
        subtitle: 'Youssef Walid (LIDO)',
        searchExtra: 'creator author lido youssef who made',
        icon: 'creator',
        onSelect: () => onOpenCreator(),
      });
    }

    if (weakCount > 0) {
      list.unshift({
        id: 'act-weak',
        group: gActions,
        title: isRTL ? `راجع النقط الضعيفة (${weakCount})` : `Review Weak Skills (${weakCount})`,
        subtitle: t.stats.reviewBannerHint,
        searchExtra: 'weak skills remediation review ضعيفة مراجعة',
        icon: 'errata',
        onSelect: () => onNavigate({ name: 'assessment', mode: 'weak' }),
      });
    }

    for (const g of groups) {
      list.push({
        id: `grp-${g.id}`,
        group: gSubjects,
        title: g.title,
        titleDir: 'ltr',
        subtitle: `${g.code} · ${t.branches.openBranches}`,
        searchExtra: `${g.titleAr} ${g.description} ${g.descriptionAr} ${g.aliasSubjectIds.join(' ')}`,
        icon: 'subject',
        onSelect: () => onNavigate({ name: 'group', groupId: g.id }),
      });
    }

    for (const s of subjects) {
      list.push({
        id: `sub-${s.id}`,
        group: gSubjects,
        title: s.title,
        titleDir: 'ltr',
        subtitle: `${s.code ?? s.title} · ${s.status === 'active' ? t.home.active : t.common.comingSoon}`,
        searchExtra: `${s.titleAr ?? ''} ${s.code ?? ''}`,
        icon: 'subject',
        onSelect: () => onNavigate({ name: 'subject', subjectId: s.id }),
      });

      for (const { lesson } of getOrderedLessons(s)) {
        list.push({
          id: `ls-${lesson.id}`,
          group: gLectures,
          title: lesson.title,
          titleDir: 'ltr',
          subtitle: `${s.title} · ${t.common.minutesShort(lesson.estimatedMinutes)}`,
          searchExtra: lesson.titleAr ?? '',
          icon: 'lesson',
          onSelect: () =>
            onNavigate({ name: 'lesson', subjectId: s.id, lessonId: lesson.id }),
        });
      }

      for (const sk of s.skills) {
        list.push({
          id: `sk-${sk.id}`,
          group: gSkills,
          title: sk.name,
          titleDir: 'ltr',
          subtitle: `${s.title} · ${t.explore.practiceSkill}`,
          searchExtra: sk.nameAr ?? '',
          icon: 'skill',
          onSelect: () =>
            onNavigate({
              name: 'assessment',
              mode: 'skill',
              subjectId: s.id,
              skillId: sk.id,
            }),
        });
      }
    }

    for (const { subject, lesson, formula } of getAllFormulas()) {
      list.push({
        id: `fm-${formula.id}`,
        group: gFormulas,
        title: formula.title,
        titleDir: 'ltr',
        subtitle: `${subject.title} · ${formula.expression}`,
        searchExtra: `${formula.titleAr ?? ''} ${formula.expression}`,
        icon: 'formula',
        onSelect: () =>
          onNavigate({
            name: 'lesson',
            subjectId: subject.id,
            lessonId: lesson.id,
            tab: 'formulas',
          }),
      });
    }

    for (const { subject, lesson, errata } of getAllErrata()) {
      list.push({
        id: `er-${errata.id}`,
        group: gErrata,
        title: errata.sourceRef,
        titleDir: 'ltr',
        subtitle: `${subject.title} · ${errata.correct}`,
        searchExtra: `${errata.written} ${errata.correct} ${errata.note}`,
        icon: 'errata',
        onSelect: () =>
          onNavigate({
            name: 'lesson',
            subjectId: subject.id,
            lessonId: lesson.id,
            tab: 'errata',
          }),
      });
    }

    return list;
  }, [onNavigate, onOpenSettings, onOpenCreator, progress, t, isRTL, lang, toggleLang]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 16);
    return entries
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.subtitle.toLowerCase().includes(q) ||
          e.group.toLowerCase().includes(q) ||
          (e.searchExtra ?? '').toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [entries, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) =>
          filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  if (!rendered) return null;

  const renderIcon = (icon: PaletteEntry['icon']) => {
    switch (icon) {
      case 'action':
        return <Compass className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />;
      case 'schedule':
        return <CalendarDays className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />;
      case 'exam':
        return <Timer className="w-4 h-4 text-[#60A5FA]" aria-hidden="true" />;
      case 'vault':
        return <NotebookPen className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />;
      case 'lab':
        return <FlaskConical className="w-4 h-4 text-[#34D399]" aria-hidden="true" />;
      case 'subject':
        return <BookOpen className="w-4 h-4 text-[#34D399]" aria-hidden="true" />;
      case 'lesson':
        return <FileCode2 className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />;
      case 'formula':
        return <Sigma className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />;
      case 'errata':
        return <AlertTriangle className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />;
      case 'skill':
        return <Target className="w-4 h-4 text-[#34D399]" aria-hidden="true" />;
      case 'lang':
        return <Globe className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />;
      case 'creator':
        return <Sparkles className="w-4 h-4 text-[#22D3EE]" aria-hidden="true" />;
    }
  };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className={`modal-backdrop fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-[#070B14]/90 ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={t.palette.ariaLabel}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`modal-surface relative z-10 w-full max-w-xl rounded-2xl border border-white/[0.1] bg-[#0F1624] shadow-2xl shadow-black/65 overflow-hidden ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
          <Search className="w-4 h-4 text-[#22D3EE] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.palette.placeholder}
            className="flex-1 bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-white/[0.08] bg-[#070B14] text-[10px] font-mono text-[#94A3B8] ltr-isolate">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-1 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#94A3B8]">
              {t.palette.emptyState}
            </div>
          ) : (
            filtered.map((entry, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    entry.onSelect();
                    onClose();
                  }}
                  className={`w-full ${isRTL ? 'text-right' : 'text-left'} flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#06B6D4]/15 border border-[#06B6D4]/35 text-[#F8FAFC]'
                      : 'border border-transparent hover:bg-white/[0.04] text-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#070B14] border border-white/[0.08] flex items-center justify-center shrink-0">
                      {renderIcon(entry.icon)}
                    </span>
                    <div className="min-w-0">
                      <p
                        dir={entry.titleDir ?? (isRTL ? 'rtl' : 'ltr')}
                        className={`text-sm font-medium text-[#F8FAFC] truncate ${
                          entry.titleDir === 'ltr'
                            ? isRTL
                              ? 'ltr-isolate text-right'
                              : 'ltr-isolate text-left'
                            : ''
                        }`}
                      >
                        {entry.title}
                      </p>
                      <p className="text-xs text-[#94A3B8] truncate">{entry.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-[10px] font-medium text-[#94A3B8] bg-[#070B14] border border-white/[0.08] px-2 py-0.5 rounded-md">
                      {entry.group}
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 rtl:rotate-180 transition-opacity ${
                        isSelected ? 'text-[#22D3EE] opacity-100' : 'text-[#94A3B8] opacity-40'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-white/[0.08] bg-[#070B14]/85 flex items-center justify-between text-[11px] text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1 py-0.5 rounded bg-[#0F1624] border border-white/[0.08] font-mono text-[10px] ltr-isolate">
                ↑↓
              </kbd>
              <span>{t.palette.hintNavigate}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1 py-0.5 rounded bg-[#0F1624] border border-white/[0.08] font-mono text-[10px] ltr-isolate">
                ↵
              </kbd>
              <span>{t.palette.hintSelect}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <kbd className="px-1 py-0.5 rounded bg-[#0F1624] border border-white/[0.08] font-mono text-[10px] ltr-isolate">
                Esc
              </kbd>
              <span>{t.palette.hintClose}</span>
            </span>
          </div>
          <span className="tabular-nums">{t.explore.resultsCount(filtered.length)}</span>
        </div>
      </div>
    </div>
  );
}
