import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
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

  const filterTabs: Array<{ id: ExploreFilter; label: string; count?: number }> = [
    { id: 'all', label: 'الكل' },
    { id: 'formulas', label: 'القوانين', count: filteredFormulas.length },
    { id: 'errata', label: 'أخطاء السلايدات', count: filteredErrata.length },
    { id: 'skills', label: 'المهارات', count: filteredSkills.length },
  ];

  return (
    <div dir="rtl" className="space-y-8 pb-20 pt-4">
      <header className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] tracking-tight">
              مكتبة الاستكشاف
            </h1>
            <p className="text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
              مرجع سريع يجمّعلك كل القوانين، تصحيحات السلايدات والشيتات، والتدريب المباشر على كل مهارة في مكان واحد.
            </p>
          </div>
          <div className="print-hide flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'lab', tab: 'converter' })}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/12 text-xs font-semibold text-[#34D399] hover:border-[#10B981] transition-all cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                مختبر <span dir="ltr" className="ltr-isolate">Computing Tech</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'mistakes' })}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.1] bg-[#070B14] text-xs font-semibold text-[#CBD5E1] hover:border-[#F59E0B]/55 transition-all cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
              <span>كراسة الغلطات</span>
              {vaultCount > 0 && (
                <span className="ltr-isolate px-1.5 py-0.5 rounded-full bg-[#F59E0B] text-[#070B14] font-mono text-[10px] font-bold leading-none tabular-nums">
                  {vaultCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'exam' })}
              className="active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.1] bg-[#070B14] text-xs font-semibold text-[#CBD5E1] hover:border-[#06B6D4]/55 transition-all cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5 text-[#22D3EE]" aria-hidden="true" />
              <span>محاكي الامتحان</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <Search
              className="w-4 h-4 text-[#22D3EE] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="explore-search" className="sr-only">
              بحث في القوانين والأخطاء والمهارات
            </label>
            <input
              id="explore-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في القوانين والأخطاء والمهارات..."
              className="w-full pr-11 pl-4 py-2.5 rounded-xl border border-white/[0.08] bg-[#070B14]/90 text-sm text-[#F8FAFC] placeholder:text-[#94A3B8] focus:border-[#06B6D4] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="تصفية مكتبة الاستكشاف"
            className="inline-flex items-center p-1 rounded-full bg-[#070B14] border border-white/[0.08] overflow-x-auto"
          >
            {filterTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={filter === t.id}
                onClick={() => setFilter(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  filter === t.id
                    ? 'bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] text-[#F8FAFC] shadow-[0_2px_10px_-2px_rgba(6,182,212,0.5)]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.count === 'number' && (
                  <span className="ltr-isolate font-mono text-[10px] opacity-85">({t.count})</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Formula & Cheat-Sheet View */}
      {(filter === 'all' || filter === 'formulas') && (
        <section aria-label="ملخص القوانين" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#F8FAFC]">ملخص القوانين</h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="print-hide active:scale-[0.97] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.1] bg-[#0F1624] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-all cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>اطبع / PDF</span>
            </button>
          </div>
          {filteredFormulas.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">مفيش قوانين مطابقة لبحثك.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFormulas.map(({ subject, lesson, formula }) => (
                <div
                  key={formula.id}
                  className="surface-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                      <span dir="ltr" className="ltr-isolate font-medium text-[#CBD5E1]">
                        {subject.title}
                      </span>
                    </div>
                    <h3 dir="ltr" className="ltr-isolate text-sm font-bold text-[#F8FAFC] text-right">
                      {formula.title}
                    </h3>
                    <div
                      dir="ltr"
                      className="ltr-isolate rounded-xl border border-[#06B6D4]/25 bg-[#070B14] px-4 py-3 font-mono text-xs sm:text-sm text-[#F8FAFC] overflow-x-auto text-left"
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
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#22D3EE] hover:text-[#67E8F9] self-start cursor-pointer"
                  >
                    <span>افتح الدرس</span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Errata & Corrections Index */}
      {(filter === 'all' || filter === 'errata') && (
        <section aria-label="أخطاء السلايدات وتصحيحاتها" className="space-y-4">
          <h2 className="text-lg font-bold text-[#F8FAFC]">أخطاء السلايدات وتصحيحاتها</h2>
          {filteredErrata.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">مفيش تصحيحات مطابقة لبحثك.</p>
          ) : (
            <div className="space-y-4">
              {filteredErrata.map(({ subject, lesson, errata }) => (
                <div
                  key={errata.id}
                  className="rounded-2xl border border-[#F59E0B]/35 border-r-4 border-r-[#F59E0B] bg-gradient-to-br from-[#F59E0B]/12 via-[#0F1624]/92 to-[#0F1624]/96 p-5 sm:p-6 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F59E0B]">
                      <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span dir="ltr" className="ltr-isolate">{errata.sourceRef}</span>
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
                      dir="ltr"
                      className="ltr-isolate text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:underline cursor-pointer"
                    >
                      {subject.title}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 ltr-isolate" dir="ltr">
                    <div className="rounded-xl border border-[#EF4444]/35 bg-[#070B14] p-3.5 text-left">
                      <span
                        dir="rtl"
                        className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#F87171]"
                      >
                        − المكتوب في السلايد
                      </span>
                      <p className="font-mono text-xs text-[#FCA5A5] mt-2 break-words">
                        {errata.written}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#10B981]/35 bg-[#070B14] p-3.5 text-left">
                      <span
                        dir="rtl"
                        className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded bg-[#10B981]/15 text-[#34D399]"
                      >
                        + التصحيح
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
        <section aria-label="تدريب مباشر حسب المهارة" className="space-y-4">
          <h2 className="text-lg font-bold text-[#F8FAFC]">تدريب مباشر حسب المهارة</h2>
          {filteredSkills.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">مفيش مهارات مطابقة لبحثك.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredSkills.map(({ subject, skill }) => {
                const metric = progress.skillMetrics[skill.id];
                const status = getSkillStatus(metric);
                const ringColor =
                  status === 'mastered'
                    ? '#10B981'
                    : status === 'needs_review'
                    ? '#F59E0B'
                    : status === 'in_progress'
                    ? '#06B6D4'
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
                    className={`text-right rounded-2xl border p-4 flex items-center gap-3.5 transition-all cursor-pointer ${
                      status === 'mastered'
                        ? 'border-[#10B981]/40 bg-[#10B981]/10 hover:border-[#10B981]'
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
                      <p
                        dir="ltr"
                        className="ltr-isolate text-sm font-semibold text-[#F8FAFC] truncate text-right"
                      >
                        {skill.name}
                      </p>
                      <p
                        dir="ltr"
                        className="ltr-isolate text-[11px] text-[#22D3EE] truncate text-right"
                      >
                        {subject.title}
                      </p>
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
