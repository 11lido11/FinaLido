import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, LifeBuoy, Play, X } from 'lucide-react';
import type { SkillDefinition } from '../types/curriculum';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { BlockRenderer } from './BlockRenderer';

interface RemediationModalProps {
  open: boolean;
  skill: SkillDefinition | null;
  subjectTitle?: string;
  consecutiveWrong: number;
  language: 'bilingual' | 'en';
  onClose: () => void;
  onStartMiniQuiz: (skillId: string) => void;
  onMarkReviewed: (skillId: string) => void;
}

export function RemediationModal({
  open,
  skill,
  subjectTitle,
  consecutiveWrong,
  language,
  onClose,
  onStartMiniQuiz,
  onMarkReviewed,
}: RemediationModalProps) {
  const [showExplanation, setShowExplanation] = useState(false);
  const { rendered, closing } = useAnimatedMount(open, 180);

  useEffect(() => {
    if (open) {
      setShowExplanation(false);
    }
  }, [open, skill?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!rendered || !skill) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F19]/80 backdrop-blur-md ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="remediation-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative z-10 w-full max-w-xl rounded-2xl border border-[#F59E0B]/35 bg-[#131A29]/95 backdrop-blur-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.07]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#F59E0B]">
              <LifeBuoy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Supportive Checkpoint · Triggered after {Math.max(2, consecutiveWrong)} misses</span>
            </div>
            <h2 id="remediation-title" className="text-lg font-bold text-[#F8FAFC]">
              Let&apos;s pause and simplify: {skill.name}
            </h2>
            {language === 'bilingual' && skill.nameAr && (
              <p dir="rtl" className="text-sm text-[#94A3B8] text-left font-arabic">
                {skill.nameAr}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close remediation prompt"
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#101827] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="space-y-2">
            <p className="text-sm leading-relaxed text-[#F8FAFC]/90">
              No stress at all — this concept tripped you up twice in a row. Catching it now saves marks on the exam. Choose whichever helps you most right now:
            </p>
            {language === 'bilingual' && (
              <p dir="rtl" className="text-sm leading-relaxed text-[#94A3B8] text-left font-arabic">
                عادي جداً! المفهوم ده وقفك مرتين ورا بعض. تقدر تقرأ شرح مبسّط سريع أو تبدأ كويز قصير مركز على النقطة دي بس.
              </p>
            )}
            {subjectTitle && (
              <p className="text-xs font-medium text-[#94A3B8]">{subjectTitle}</p>
            )}
          </div>

          {/* Primary one-click actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setShowExplanation(true)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                showExplanation
                  ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-[#F8FAFC]'
                  : 'border-white/[0.08] bg-[#0B0F19] text-[#F8FAFC] hover:border-[#3B82F6]'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>View Simplified Explanation</span>
            </button>

            <button
              type="button"
              onClick={() => onStartMiniQuiz(skill.id)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold bg-[#3B82F6] text-[#F8FAFC] hover:bg-[#2563EB] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Start Targeted Mini-Quiz</span>
            </button>
          </div>

          {/* Inline Simplified Explanation */}
          {showExplanation && (
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
                <h3 className="text-sm font-semibold text-[#F8FAFC]">
                  Simplified Breakdown
                </h3>
              </div>

              {skill.simplifiedExplanation && skill.simplifiedExplanation.length > 0 ? (
                <BlockRenderer blocks={skill.simplifiedExplanation} language={language} />
              ) : (
                <p className="text-sm text-[#94A3B8]">{skill.description}</p>
              )}

              <div className="pt-3 border-t border-[#334155] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#94A3B8]">
                  Feeling clearer now? Clear the flag or verify with a mini-quiz.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onMarkReviewed(skill.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#22C55E] text-[#101827] hover:bg-[#16A34A] transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Got It, Clear Flag</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
