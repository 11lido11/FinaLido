import { AlertTriangle, ArrowLeft, CheckCircle2, Target, TrendingUp } from 'lucide-react';
import type { StudentProgress } from '../types/progress';
import { getSkillStatus, getWeakSkillIds } from '../engine/assessmentEngine';
import { getSkillById, getTotalLessonsCount, getTotalSkillsCount } from '../data/registry';
import { useCountUp } from '../hooks/useCountUp';
import { handleCardSpotlight } from '../utils/spotlight';
import { ProgressRing } from './ProgressRing';

interface DashboardStripProps {
  progress: StudentProgress;
  onOpenSkillRemediation: (subjectId: string, skillId: string) => void;
  onStartWeakQuiz: () => void;
}

export function DashboardStrip({
  progress,
  onOpenSkillRemediation,
  onStartWeakQuiz,
}: DashboardStripProps) {
  const totalLessons = getTotalLessonsCount();
  const completedCount = progress.completedLessonIds.length;
  const completionPct =
    totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0;

  const totalSkills = getTotalSkillsCount();
  const allMetrics = Object.values(progress.skillMetrics);
  const masteredSkills = allMetrics.filter((m) => getSkillStatus(m) === 'mastered').length;

  const totalAttempts = allMetrics.reduce((sum, m) => sum + m.attempts, 0);
  const totalCorrect = allMetrics.reduce((sum, m) => sum + m.correct, 0);
  const accuracyPct =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;

  const animatedCompletion = useCountUp(completionPct, 620);
  const animatedMastered = useCountUp(masteredSkills, 560);
  const animatedAccuracy = useCountUp(accuracyPct ?? 0, 620);

  const weakSkillIds = getWeakSkillIds(progress);

  return (
    <section dir="rtl" aria-label="ملخص تقدمك في المذاكرة" className="space-y-5">
      {/* 4 Compact Animated Glass Tiles */}
      <div className="surface-card rounded-2xl grid grid-cols-2 md:grid-cols-4 md:divide-x md:divide-x-reverse divide-white/[0.06] overflow-hidden">
        {/* Progress */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 sm:px-5 py-4 flex items-center gap-3 min-h-[78px]"
        >
          <ProgressRing
            value={completionPct}
            size={42}
            strokeWidth={4}
            color="#10B981"
            trackColor="rgba(255,255,255,0.08)"
            label={`نسبة الإنجاز ${completionPct}%`}
          />
          <div className="min-w-0 leading-snug">
            <p className="text-xs font-medium text-[#94A3B8]">نسبة الإنجاز</p>
            <div className="flex items-baseline gap-1.5 mt-0.5 ltr-isolate justify-end">
              <span className="text-lg font-bold font-mono text-[#F8FAFC] tabular-nums">
                {animatedCompletion}%
              </span>
              <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                {completedCount}/{totalLessons}
              </span>
            </div>
          </div>
        </div>

        {/* Skills Mastered */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 sm:px-5 py-4 flex items-center gap-3 min-h-[78px] border-r border-white/[0.06] md:border-r-0"
        >
          <span className="w-10 h-10 rounded-xl bg-[#06B6D4]/12 border border-[#06B6D4]/25 flex items-center justify-center shrink-0">
            <Target className="w-4.5 h-4.5 text-[#22D3EE]" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-snug">
            <p className="text-xs font-medium text-[#94A3B8] truncate">المهارات اللي أتقنتها</p>
            <div
              dir="ltr"
              className="ltr-isolate inline-flex flex-row items-baseline gap-1 font-mono tabular-nums mt-0.5"
            >
              <span className="text-lg font-bold text-[#F8FAFC]">{animatedMastered}</span>
              <span className="text-xs font-medium text-[#94A3B8]">/</span>
              <span className="text-xs font-medium text-[#94A3B8]">{totalSkills}</span>
            </div>
          </div>
        </div>

        {/* Quiz Accuracy */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 sm:px-5 py-4 flex items-center gap-3 min-h-[78px] border-t border-white/[0.06] md:border-t-0"
        >
          <span className="w-10 h-10 rounded-xl bg-[#10B981]/12 border border-[#10B981]/25 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4.5 h-4.5 text-[#34D399]" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-snug">
            <p className="text-xs font-medium text-[#94A3B8]">دقة الكويزات</p>
            <div className="flex items-baseline gap-1.5 mt-0.5 ltr-isolate justify-end">
              <span className="text-lg font-bold font-mono text-[#F8FAFC] tabular-nums">
                {accuracyPct !== null ? `${animatedAccuracy}%` : '—'}
              </span>
              {totalAttempts > 0 && (
                <span className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                  {totalCorrect}/{totalAttempts}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Review Queue */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 sm:px-5 py-4 flex items-center gap-3 min-h-[78px] border-t border-r border-white/[0.06] md:border-t-0 md:border-r-0"
        >
          <span
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              weakSkillIds.length > 0
                ? 'bg-[#F59E0B]/12 border-[#F59E0B]/28'
                : 'bg-[#10B981]/12 border-[#10B981]/25'
            }`}
          >
            {weakSkillIds.length > 0 ? (
              <AlertTriangle className="w-4.5 h-4.5 text-[#FBBF24]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4.5 h-4.5 text-[#34D399]" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 leading-snug">
            <p className="text-xs font-medium text-[#94A3B8]">للمراجعة</p>
            {weakSkillIds.length > 0 ? (
              <p className="text-base sm:text-lg font-bold text-[#FBBF24] tabular-nums mt-0.5">
                {weakSkillIds.length}{' '}
                <span className="text-xs font-medium text-[#94A3B8]">مهارة</span>
              </p>
            ) : (
              <p className="text-sm sm:text-base font-bold text-[#34D399] mt-0.5">
                كله تمام ✓
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Prominent Recommended Review Banner (appears only when triggered) */}
      {weakSkillIds.length > 0 && (
        <div
          role="region"
          aria-label="مهارات محتاجة مراجعة"
          className="amber-review-pulse rounded-2xl border border-[#F59E0B]/30 bg-[#0F1624]/90 backdrop-blur-md p-4 sm:px-5 sm:py-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-center gap-2 text-sm font-bold text-[#FBBF24]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>نقط محتاجة مراجعة سريعة</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                <span>راجع المهارات دي عشان تثبّت الدرجة في الامتحان:</span>
                {weakSkillIds.map((skillId) => {
                  const found = getSkillById(skillId);
                  return (
                    <button
                      key={skillId}
                      type="button"
                      onClick={() => onOpenSkillRemediation(found?.subject.id ?? '', skillId)}
                      className="ltr-isolate inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium bg-[#070B14] border border-[#F59E0B]/30 text-[#F8FAFC] hover:border-[#F59E0B] transition-colors cursor-pointer"
                    >
                      <span>{found?.skill.name ?? skillId}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={onStartWeakQuiz}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-[#F59E0B] text-[#070B14] hover:bg-[#D97706] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>اتدرب عليها</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
