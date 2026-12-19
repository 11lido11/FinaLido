import { AlertTriangle, Archive, ArrowRight, CheckCircle2, Target, Timer, TrendingUp } from 'lucide-react';
import type { StudentProgress } from '../types/progress';
import { getSkillStatus, getWeakSkillIds } from '../engine/assessmentEngine';
import { getSkillById, getTotalLessonsCount, getTotalSkillsCount } from '../data/registry';
import { useCountUp } from '../hooks/useCountUp';
import { handleCardSpotlight } from '../utils/spotlight';
import { ProgressRing } from './ProgressRing';

interface DashboardStripProps {
  progress: StudentProgress;
  vaultCount?: number;
  onOpenSkillRemediation: (subjectId: string, skillId: string) => void;
  onStartWeakQuiz: () => void;
  onOpenMistakeVault?: () => void;
  onOpenExamMode?: () => void;
}

export function DashboardStrip({
  progress,
  vaultCount = 0,
  onOpenSkillRemediation,
  onStartWeakQuiz,
  onOpenMistakeVault,
  onOpenExamMode,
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
    <section aria-label="Study progress overview" className="space-y-4">
      {/* Compact single horizontal stats strip (~72–80px height) */}
      <div className="surface-card rounded-2xl grid grid-cols-2 md:grid-cols-4 md:divide-x divide-white/[0.06] overflow-hidden">
        {/* Overall Progress */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 lg:px-5 py-4 flex items-center gap-3 min-h-[74px]"
        >
          <ProgressRing
            value={completionPct}
            size={40}
            strokeWidth={4}
            color="#10B981"
            trackColor="rgba(255,255,255,0.08)"
            label={`${completionPct}% overall completion`}
          />
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-medium text-[#94A3B8]">Progress</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-bold text-[#F8FAFC] tabular-nums">{animatedCompletion}%</span>
              <span className="text-[11px] text-[#94A3B8] tabular-nums truncate">
                {completedCount}/{totalLessons}
              </span>
            </div>
          </div>
        </div>

        {/* Skills Mastered */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 lg:px-5 py-4 flex items-center gap-3 min-h-[74px] border-l border-white/[0.06] md:border-l-0"
        >
          <span className="w-9 h-9 rounded-xl bg-[#3B82F6]/12 border border-[#3B82F6]/20 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-medium text-[#94A3B8]">Skills Mastered</p>
            <p className="text-lg font-bold text-[#F8FAFC] tabular-nums mt-0.5">
              {animatedMastered}
              <span className="text-xs font-medium text-[#94A3B8]"> / {totalSkills}</span>
            </p>
          </div>
        </div>

        {/* Quiz Accuracy */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 lg:px-5 py-4 flex items-center gap-3 min-h-[74px] border-t border-white/[0.06] md:border-t-0"
        >
          <span className="w-9 h-9 rounded-xl bg-[#10B981]/12 border border-[#10B981]/20 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-medium text-[#94A3B8]">Quiz Accuracy</p>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-bold text-[#F8FAFC] tabular-nums">
                {accuracyPct !== null ? `${animatedAccuracy}%` : '—'}
              </span>
              {totalAttempts > 0 && (
                <span className="text-[11px] text-[#94A3B8] tabular-nums">
                  {totalCorrect}/{totalAttempts}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Review Queue */}
        <div
          onMouseMove={handleCardSpotlight}
          className="spotlight-card px-4 lg:px-5 py-4 flex items-center gap-3 min-h-[74px] border-t border-l border-white/[0.06] md:border-t-0 md:border-l-0"
        >
          <span
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              weakSkillIds.length > 0
                ? 'bg-[#F59E0B]/12 border-[#F59E0B]/28'
                : 'bg-[#10B981]/12 border-[#10B981]/20'
            }`}
          >
            {weakSkillIds.length > 0 ? (
              <AlertTriangle className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-medium text-[#94A3B8]">Review Queue</p>
            <p
              className={`text-lg font-bold tabular-nums mt-0.5 ${
                weakSkillIds.length > 0 ? 'text-[#F59E0B]' : 'text-[#F8FAFC]'
              }`}
            >
              {weakSkillIds.length}
              <span className="text-xs font-normal text-[#94A3B8] ml-1.5">
                {weakSkillIds.length > 0 ? 'to review' : 'all clear'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Compact quick study tools strip: Mistake Vault + Timed Exam Mode */}
      {(onOpenMistakeVault || onOpenExamMode) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenMistakeVault && (
            <button
              type="button"
              onClick={onOpenMistakeVault}
              className={`active:scale-[0.97] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                vaultCount > 0
                  ? 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24] hover:border-[#F59E0B]'
                  : 'border-white/[0.08] bg-[#131A29] text-[#CBD5E1] hover:border-[#3B82F6]/45 hover:text-[#F8FAFC]'
              }`}
            >
              <Archive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Mistake Vault</span>
              {vaultCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#F59E0B] text-[#0B0F19] font-mono text-[10px] font-bold tabular-nums leading-none">
                  {vaultCount}
                </span>
              )}
            </button>
          )}
          {onOpenExamMode && (
            <button
              type="button"
              onClick={onOpenExamMode}
              className="active:scale-[0.97] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/[0.08] bg-[#131A29] text-xs font-semibold text-[#CBD5E1] hover:border-[#3B82F6]/45 hover:text-[#F8FAFC] transition-all cursor-pointer"
            >
              <Timer className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" aria-hidden="true" />
              <span>Exam Mode</span>
            </button>
          )}
        </div>
      )}

      {/* Prominent Recommended Review Banner (appears only when triggered) */}
      {weakSkillIds.length > 0 && (
        <div
          role="region"
          aria-label="Recommended review skills"
          className="amber-review-pulse rounded-2xl border border-[#F59E0B]/28 border-l-4 border-l-[#F59E0B] bg-[#131A29] p-4 sm:px-5 sm:py-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F59E0B]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Recommended Review</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                <span>Review these concepts to boost your confidence:</span>
                {weakSkillIds.map((skillId) => {
                  const found = getSkillById(skillId);
                  return (
                    <button
                      key={skillId}
                      type="button"
                      onClick={() => onOpenSkillRemediation(found?.subject.id ?? '', skillId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-medium bg-[#0B0F19] border border-[#F59E0B]/30 text-[#F8FAFC] hover:border-[#F59E0B] transition-colors cursor-pointer"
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
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[#F59E0B] text-[#0B0F19] hover:bg-[#D97706] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Practice Now</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
