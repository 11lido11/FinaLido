import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Cpu,
  Printer,
  Search,
  Timer,
} from 'lucide-react';
import {
  getAllErrata,
  getAllFormulas,
  getAllSubjects,
} from '../data/registry';
import { getSkillStatus } from '../engine/assessmentEngine';
import { ProgressRing } from '../components/ProgressRing';
import type { StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

type ExploreFilter = 'all' | 'formulas' | 'errata' | 'skills';

interface ExplorePageProps {
  initialQuery?: string;
  initialFilter?: ExploreFilter;
  progress: StudentProgress;
  vaultCount?: number;
  onNavigate: (route: RouteView) => void;
}

export function ExplorePage({
  initialQuery = '',
  initialFilter = 'all',
  progress,
  vaultCount = 0,
  onNavigate,
}: ExplorePageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<ExploreFilter>(initialFilter);

  const subjects = getAllSubjects();
  const allFormulas = useMemo(() => getAllFormulas(), []);
  const allErrata = useMemo(() => getAllErrata(), []);
  const allSkills = useMemo(
    () =>
      subjects.flatMap((subject) =>
        subject.skills.map((skill) => ({ subject, skill }))
      ),
    [subjects]
  );

  const q = query.trim().toLowerCase();

  const filteredFormulas = useMemo(
    () =>
      allFormulas.filter(
        ({ subject, formula }) =>
          !q ||
          formula.title.toLowerCase().includes(q) ||
          formula.expression.toLowerCase().includes(q) ||
          (formula.note ?? '').toLowerCase().includes(q) ||
          subject.title.toLowerCase().includes(q) ||
          (formula.skillId ?? '').toLowerCase().includes(q)
      ),
    [allFormulas, q]
  );

  const filteredErrata = useMemo(
    () =>
      allErrata.filter(
        ({ subject, errata }) =>
          !q ||
          errata.sourceRef.toLowerCase().includes(q) ||
          errata.written.toLowerCase().includes(q) ||
          errata.correct.toLowerCase().includes(q) ||
          errata.note.toLowerCase().includes(q) ||
          subject.title.toLowerCase().includes(q)
      ),
    [allErrata, q]
  );

  const filteredSkills = useMemo(
    () =>
      allSkills.filter(
        ({ subject, skill }) =>
          !q ||
          skill.id.toLowerCase().includes(q) ||
          skill.name.toLowerCase().includes(q) ||
          (skill.nameAr ?? '').toLowerCase().includes(q) ||
          skill.description.toLowerCase().includes(q) ||
          subject.title.toLowerCase().includes(q)
      ),
    [allSkills, q]
  );

  const filterTabs: Array<{ id: ExploreFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'formulas', label: `Formulas (${filteredFormulas.length})` },
    { id: 'errata', label: `Errata (${filteredErrata.length})` },
    { id: 'skills', label: `Skills (${filteredSkills.length})` },
  ];

  return (
    <div className="space-y-8 pb-20 pt-4">
      <header className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
              Explore Library
            </h1>
            <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
              Quick reference hub across your courses: cheat-sheet formulas, official slide and sheet corrections, and open practice by topic.
            </p>
          </div>
          <div className="print-hide flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'lab', tab: 'converter' })}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/12 text-xs font-semibold text-[#34D399] hover:border-[#10B981] transition-all cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Computing Lab</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'mistakes' })}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.1] bg-[#0B0F19] text-xs font-semibold text-[#CBD5E1] hover:border-[#F59E0B]/55 transition-all cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
              <span>Mistake Vault</span>
              {vaultCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#F59E0B] text-[#0B0F19] font-mono text-[10px] font-bold leading-none tabular-nums">
                  {vaultCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'exam' })}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.1] bg-[#0B0F19] text-xs font-semibold text-[#CBD5E1] hover:border-[#3B82F6]/55 transition-all cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
              <span>Exam Mode</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="w-4 h-4 text-[#94A3B8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="explore-search" className="sr-only">
              Filter formulas, errata, and skills
            </label>
            <input
              id="explore-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topics, formulas, or corrections..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-white/[0.08] bg-[#0B0F19]/90 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Explore category filter"
            className="inline-flex items-center p-1 rounded-full bg-[#0B0F19] border border-white/[0.08] overflow-x-auto"
          >
            {filterTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={filter === t.id}
                onClick={() => setFilter(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  filter === t.id
                    ? 'bg-[#3B82F6] text-[#F8FAFC] shadow-[0_2px_10px_-2px_rgba(59,130,246,0.5)]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Formula & Cheat-Sheet View */}
      {(filter === 'all' || filter === 'formulas') && (
        <section aria-label="Formula cheat sheet" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Formula &amp; Cheat-Sheet View</h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="print-hide active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#131A29] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#3B82F6]/45 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
          </div>
          {filteredFormulas.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No formulas match your filter.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFormulas.map(({ subject, lesson, formula }) => (
                <div
                  key={formula.id}
                  className="surface-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                      <span className="font-medium text-[#CBD5E1]">{subject.title}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#F8FAFC]">{formula.title}</h3>
                    <div
                      dir="ltr"
                      className="ltr-isolate rounded-xl border border-[#3B82F6]/25 bg-[#0B1120] px-4 py-3 font-mono text-xs sm:text-sm text-[#F8FAFC] overflow-x-auto"
                    >
                      {formula.expression}
                    </div>
                    {formula.note && (
                      <p className="text-xs text-[#94A3B8] leading-relaxed">{formula.note}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        name: 'lesson',
                        subjectId: subject.id,
                        lessonId: lesson.id,
                        tab: 'formulas',
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#60A5FA] hover:text-[#93C5FD] self-start cursor-pointer"
                  >
                    <span>Open lesson</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Errata & Corrections Index */}
      {(filter === 'all' || filter === 'errata') && (
        <section aria-label="Errata and corrections index" className="space-y-4">
          <h2 className="text-lg font-bold text-[#F8FAFC]">Errata &amp; Corrections Index</h2>
          {filteredErrata.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No errata notes match your filter.</p>
          ) : (
            <div className="space-y-4">
              {filteredErrata.map(({ subject, lesson, errata }) => (
                <div
                  key={errata.id}
                  className="rounded-2xl border border-[#F59E0B]/35 border-l-4 border-l-[#F59E0B] bg-gradient-to-br from-[#F59E0B]/12 via-[#1E293B]/90 to-[#1E293B]/95 p-5 sm:p-6 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F59E0B]">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{errata.sourceRef}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({
                          name: 'lesson',
                          subjectId: subject.id,
                          lessonId: lesson.id,
                          tab: 'errata',
                        })
                      }
                      className="text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:underline cursor-pointer"
                    >
                      {subject.title}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ltr-isolate" dir="ltr">
                    <div className="rounded-xl border border-[#EF4444]/35 bg-[#0B1120] p-3.5">
                      <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#F87171]">
                        − Written
                      </span>
                      <p className="font-mono text-xs text-[#FCA5A5] mt-2 break-words">
                        {errata.written}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#22C55E]/35 bg-[#0B1120] p-3.5">
                      <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-[#22C55E]/15 text-[#4ADE80]">
                        + Correct
                      </span>
                      <p className="font-mono text-xs text-[#86EFAC] mt-2 break-words">
                        {errata.correct}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[#E2E8F0] leading-relaxed">
                    {errata.note}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Open Practice by Skill */}
      {(filter === 'all' || filter === 'skills') && (
        <section aria-label="Open practice by skill" className="space-y-4">
          <h2 className="text-lg font-bold text-[#F8FAFC]">Open Practice by Skill</h2>
          {filteredSkills.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">No skills match your filter.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredSkills.map(({ subject, skill }) => {
                const metric = progress.skillMetrics[skill.id];
                const status = getSkillStatus(metric);
                const ringColor =
                  status === 'mastered'
                    ? '#22C55E'
                    : status === 'needs_review'
                    ? '#F59E0B'
                    : status === 'in_progress'
                    ? '#3B82F6'
                    : '#475569';
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() =>
                      onNavigate({
                        name: 'assessment',
                        mode: 'skill',
                        subjectId: subject.id,
                        skillId: skill.id,
                      })
                    }
                    className={`text-left rounded-2xl border p-4 flex items-center gap-3.5 transition-all cursor-pointer ${
                      status === 'mastered'
                        ? 'border-[#22C55E]/40 bg-[#22C55E]/10 hover:border-[#22C55E]'
                        : status === 'needs_review'
                        ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 hover:border-[#F59E0B]'
                        : 'surface-card-interactive'
                    }`}
                  >
                    <ProgressRing
                      value={metric?.masteryScore ?? 0}
                      size={42}
                      strokeWidth={4}
                      color={ringColor}
                      showValue
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-semibold text-[#F8FAFC] truncate">
                        {skill.name}
                      </p>
                      <p className="text-[11px] text-[#60A5FA] truncate">{subject.title}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
