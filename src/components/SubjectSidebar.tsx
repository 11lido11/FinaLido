import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Clock,
  FileText,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import type { Subject } from '../types/curriculum';
import { lessonKey, type StudentProgress } from '../types/progress';
import type { RouteView } from '../engine/router';

interface SubjectSidebarProps {
  subject: Subject;
  activeLessonId?: string;
  progress: StudentProgress;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate: (route: RouteView) => void;
}

export function SubjectSidebar({
  subject,
  activeLessonId,
  progress,
  collapsed,
  onToggleCollapse,
  onNavigate,
}: SubjectSidebarProps) {
  const [openModules, setOpenModules] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const m of subject.modules) {
      init[m.id] = true;
    }
    return init;
  });

  if (collapsed) {
    return (
      <aside className="print-hide hidden lg:flex flex-col items-center py-3 w-12 shrink-0 sticky top-20 h-fit rounded-xl surface-card">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="فتح قائمة المحاضرات"
          title="فتح قائمة المحاضرات"
          className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
        </button>
      </aside>
    );
  }

  const sortedModules = [...subject.modules].sort((a, b) => a.order - b.order);

  return (
    <aside
      dir="rtl"
      aria-label="قائمة أجزاء ومحاضرات المادة"
      className="print-hide hidden lg:flex flex-col w-64 xl:w-72 shrink-0 sticky top-20 max-h-[calc(100vh-6rem)] rounded-xl surface-card overflow-hidden"
    >
      <div className="px-4 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'subject', subjectId: subject.id })}
          className="text-right min-w-0 cursor-pointer group"
        >
          {subject.code && (
            <p
              dir="ltr"
              className="ltr-isolate text-[10px] font-mono text-[#22D3EE] uppercase tracking-wider text-right"
            >
              {subject.code}
            </p>
          )}
          <p
            dir="ltr"
            className="ltr-isolate text-xs font-bold text-[#F8FAFC] truncate group-hover:text-[#22D3EE] transition-colors text-right"
          >
            {subject.title}
          </p>
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="طي قائمة المحاضرات"
          title="طي القائمة"
          className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
        >
          <PanelRightClose className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="overflow-y-auto p-3 space-y-2 flex-1">
        {sortedModules.length === 0 ? (
          <p className="text-xs text-[#94A3B8] p-3 leading-relaxed">
            لسه مفيش محاضرات متاحة للمادة دي.
          </p>
        ) : (
          sortedModules.map((mod) => {
            const isOpen = openModules[mod.id] !== false;
            const modDone = mod.lessons.filter((l) =>
              progress.completedLessonIds.includes(lessonKey(subject.id, l.id))
            ).length;

            return (
              <div key={mod.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() =>
                    setOpenModules((prev) => ({ ...prev, [mod.id]: !isOpen }))
                  }
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-right hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronLeft className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                    )}
                    <span dir="ltr" className="ltr-isolate text-xs font-semibold text-[#F8FAFC] truncate">
                      {mod.title}
                    </span>
                  </div>
                  <span className="ltr-isolate text-[10px] font-mono text-[#94A3B8] tabular-nums shrink-0">
                    {modDone}/{mod.lessons.length}
                  </span>
                </button>

                {isOpen && (
                  <div className="pr-3 space-y-1">
                    {mod.lessons.length === 0 ? (
                      <div className="px-3 py-2 text-[11px] text-[#94A3B8]/80 border border-dashed border-white/[0.08] rounded-lg">
                        قريباً
                      </div>
                    ) : (
                      [...mod.lessons]
                        .sort((a, b) => a.order - b.order)
                        .map((lesson) => {
                          const isActive = lesson.id === activeLessonId;
                          const isDone = progress.completedLessonIds.includes(
                            lessonKey(subject.id, lesson.id)
                          );
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() =>
                                onNavigate({
                                  name: 'lesson',
                                  subjectId: subject.id,
                                  lessonId: lesson.id,
                                })
                              }
                              className={`relative w-full text-right px-3 py-2 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                                isActive
                                  ? 'bg-[#06B6D4]/15 text-[#F8FAFC] border border-[#06B6D4]/35'
                                  : 'border border-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
                              }`}
                            >
                              {isActive && (
                                <span
                                  aria-hidden="true"
                                  className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-gradient-to-b from-[#3B82F6] via-[#06B6D4] to-[#10B981] shadow-[0_0_8px_rgba(6,182,212,0.75)]"
                                />
                              )}
                              {isDone ? (
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5"
                                  aria-label="مكتمل"
                                />
                              ) : (
                                <FileText
                                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                    isActive ? 'text-[#22D3EE]' : 'text-[#94A3B8]/70'
                                  }`}
                                  aria-hidden="true"
                                />
                              )}
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <p
                                  dir="ltr"
                                  className="ltr-isolate text-xs font-medium leading-snug line-clamp-2 text-right"
                                >
                                  {lesson.title}
                                </p>
                                <span className="inline-flex items-center gap-1 text-[10px] text-[#94A3B8] tabular-nums">
                                  <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                                  <span className="font-mono ltr-isolate">{lesson.estimatedMinutes}</span>
                                  <span>دقيقة</span>
                                </span>
                              </div>
                            </button>
                          );
                        })
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
