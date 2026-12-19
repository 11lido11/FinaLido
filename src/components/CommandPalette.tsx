import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Compass,
  FileCode2,
  FlaskConical,
  Search,
  Sigma,
  Target,
  X,
} from 'lucide-react';
import {
  getAllErrata,
  getAllFormulas,
  getAllSubjects,
  getOrderedLessons,
} from '../data/registry';
import type { RouteView } from '../engine/router';
import { getWeakSkillIds } from '../engine/assessmentEngine';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import type { StudentProgress } from '../types/progress';

interface CommandPaletteProps {
  open: boolean;
  progress: StudentProgress;
  onClose: () => void;
  onNavigate: (route: RouteView) => void;
  onOpenSettings: () => void;
}

interface PaletteEntry {
  id: string;
  group: 'Quick Actions' | 'Subjects' | 'Lessons' | 'Formulas' | 'Errata' | 'Skills';
  title: string;
  subtitle: string;
  icon: 'action' | 'subject' | 'lesson' | 'formula' | 'errata' | 'skill';
  onSelect: () => void;
}

export function CommandPalette({
  open,
  progress,
  onClose,
  onNavigate,
  onOpenSettings,
}: CommandPaletteProps) {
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
    const subjects = getAllSubjects();
    const weakCount = getWeakSkillIds(progress).length;
    const list: PaletteEntry[] = [
      {
        id: 'act-explore',
        group: 'Quick Actions',
        title: 'Open Explore Library',
        subtitle: 'Formulas, errata index & skill practice',
        icon: 'action',
        onSelect: () => onNavigate({ name: 'explore' }),
      },
      {
        id: 'act-assessment',
        group: 'Quick Actions',
        title: 'Start Smart Quiz',
        subtitle: 'Shuffled MCQ, True/False & Short Answer runner',
        icon: 'action',
        onSelect: () => onNavigate({ name: 'assessment' }),
      },
      {
        id: 'act-settings',
        group: 'Quick Actions',
        title: 'Settings & Backup',
        subtitle: 'Language toggle, backup & reset',
        icon: 'action',
        onSelect: () => onOpenSettings(),
      },
    ];

    if (weakCount > 0) {
      list.unshift({
        id: 'act-weak',
        group: 'Quick Actions',
        title: `Review Weak Skills (${weakCount})`,
        subtitle: 'Focused remediation quiz for flagged skills',
        icon: 'errata',
        onSelect: () => onNavigate({ name: 'assessment', mode: 'weak' }),
      });
    }

    for (const s of subjects) {
      list.push({
        id: `sub-${s.id}`,
        group: 'Subjects',
        title: s.title,
        subtitle: `${s.code ?? s.title} · ${s.status === 'active' ? 'Active' : 'Coming Soon'}`,
        icon: 'subject',
        onSelect: () => onNavigate({ name: 'subject', subjectId: s.id }),
      });

      for (const { lesson } of getOrderedLessons(s)) {
        list.push({
          id: `ls-${lesson.id}`,
          group: 'Lessons',
          title: lesson.title,
          subtitle: `${s.title} · ${lesson.estimatedMinutes} min`,
          icon: 'lesson',
          onSelect: () =>
            onNavigate({ name: 'lesson', subjectId: s.id, lessonId: lesson.id }),
        });
      }

      for (const sk of s.skills) {
        list.push({
          id: `sk-${sk.id}`,
          group: 'Skills',
          title: sk.name,
          subtitle: `${s.title} · Practice topic`,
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
        group: 'Formulas',
        title: formula.title,
        subtitle: `${subject.title} · ${formula.expression}`,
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
        group: 'Errata',
        title: errata.sourceRef,
        subtitle: `${subject.title} · ${errata.correct}`,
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
  }, [onNavigate, onOpenSettings, progress]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 14);
    return entries
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.subtitle.toLowerCase().includes(q) ||
          e.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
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
        return <Compass className="w-4 h-4 text-[#60A5FA]" aria-hidden="true" />;
      case 'subject':
        return <BookOpen className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />;
      case 'lesson':
        return <FileCode2 className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />;
      case 'formula':
        return <Sigma className="w-4 h-4 text-[#60A5FA]" aria-hidden="true" />;
      case 'errata':
        return <AlertTriangle className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />;
      case 'skill':
        return <Target className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />;
      default:
        return <FlaskConical className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />;
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-[#0B0F19]/80 backdrop-blur-md ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette search"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative z-10 w-full max-w-xl rounded-2xl border border-white/[0.1] bg-[#131A29]/95 backdrop-blur-xl shadow-2xl shadow-black/60 overflow-hidden ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.07]">
          <Search className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a subject, lesson, formula, or topic..."
            className="flex-1 bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-white/[0.08] bg-[#0B0F19] text-[10px] font-mono text-[#94A3B8]">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#94A3B8]">
              No matches for &ldquo;{query}&rdquo;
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
                  className={`w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#3B82F6]/15 border border-[#3B82F6]/35 text-[#F8FAFC]'
                      : 'border border-transparent hover:bg-white/[0.04] text-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#0B0F19] border border-white/[0.08] flex items-center justify-center shrink-0">
                      {renderIcon(entry.icon)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F8FAFC] truncate">{entry.title}</p>
                      <p className="text-xs text-[#94A3B8] truncate">{entry.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-[10px] font-medium text-[#94A3B8] bg-[#0B0F19] border border-white/[0.08] px-2 py-0.5 rounded-md">
                      {entry.group}
                    </span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 transition-opacity ${
                        isSelected ? 'text-[#60A5FA] opacity-100' : 'text-[#94A3B8] opacity-40'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Keyboard footer hint */}
        <div className="px-4 py-2.5 border-t border-white/[0.07] bg-[#0B0F19]/80 flex items-center justify-between text-[11px] text-[#94A3B8]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-[#131A29] border border-white/[0.08] font-mono text-[10px]">↑↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-[#131A29] border border-white/[0.08] font-mono text-[10px]">↵</kbd>
              Open
            </span>
          </div>
          <span className="font-mono">{filtered.length} results</span>
        </div>
      </div>
    </div>
  );
}
