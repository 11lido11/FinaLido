import { useEffect, useState, useCallback } from 'react';

import { getGroupForLegacySubjectId } from '../data/subjectGroups';

export type LabTabId = 'converter' | 'binary' | 'huffman';

export type RouteView =
  | { name: 'home' }
  | { name: 'group'; groupId: string }
  | { name: 'subject'; subjectId: string }
  | { name: 'lesson'; subjectId: string; lessonId: string; tab?: string }
  | {
      name: 'assessment';
      subjectId?: string;
      lessonId?: string;
      skillId?: string;
      mode?: 'subject' | 'lesson' | 'skill' | 'weak';
    }
  | { name: 'mistakes'; subjectId?: string }
  | { name: 'exam'; subjectId?: string }
  | { name: 'lab'; tab?: LabTabId }
  | { name: 'schedule' }
  | { name: 'rescue'; subjectId: string }
  | { name: 'duel'; payload: string };

function isLegacyExploreHash(hash: string): boolean {
  const pathPart = hash.replace(/^#/, '').split('?')[0] || '';
  const firstSegment = pathPart.split('/').filter(Boolean)[0];
  return firstSegment === 'explore';
}

export function parseHash(hash: string): RouteView {
  const raw = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(queryPart || '');

  if (segments.length === 0) {
    return { name: 'home' };
  }

  if (segments[0] === 'group' && segments[1]) {
    return {
      name: 'group',
      groupId: segments[1],
    };
  }

  if (segments[0] === 'subject' && segments[1]) {
    if (segments[2] === 'rescue') {
      return {
        name: 'rescue',
        subjectId: segments[1],
      };
    }
    if (segments[2] === 'lesson' && segments[3]) {
      return {
        name: 'lesson',
        subjectId: segments[1],
        lessonId: segments[3],
        tab: params.get('tab') || undefined,
      };
    }
    const legacyGroup = getGroupForLegacySubjectId(segments[1]);
    if (legacyGroup) {
      return {
        name: 'group',
        groupId: legacyGroup.id,
      };
    }
    return {
      name: 'subject',
      subjectId: segments[1],
    };
  }

  if (segments[0] === 'explore') {
    return { name: 'home' };
  }

  if (segments[0] === 'assessment') {
    const m = params.get('mode');
    const mode =
      m === 'subject' || m === 'lesson' || m === 'skill' || m === 'weak'
        ? m
        : undefined;
    return {
      name: 'assessment',
      subjectId: params.get('subject') || undefined,
      lessonId: params.get('lesson') || undefined,
      skillId: params.get('skill') || undefined,
      mode,
    };
  }

  if (segments[0] === 'mistakes') {
    return {
      name: 'mistakes',
      subjectId: params.get('subject') || undefined,
    };
  }

  if (segments[0] === 'exam') {
    return {
      name: 'exam',
      subjectId: params.get('subject') || undefined,
    };
  }

  if (segments[0] === 'lab') {
    const t = params.get('tab');
    const tab: LabTabId =
      t === 'binary' || t === 'huffman' || t === 'converter' ? t : 'converter';
    return { name: 'lab', tab };
  }

  if (segments[0] === 'schedule') {
    return { name: 'schedule' };
  }

  if (segments[0] === 'duel') {
    return { name: 'duel', payload: segments[1] ?? '' };
  }

  return { name: 'home' };
}

export function buildHash(route: RouteView): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'group':
      return `#/group/${encodeURIComponent(route.groupId)}`;
    case 'subject':
      return `#/subject/${encodeURIComponent(route.subjectId)}`;
    case 'lesson': {
      const qs = route.tab ? `?tab=${encodeURIComponent(route.tab)}` : '';
      return `#/subject/${encodeURIComponent(route.subjectId)}/lesson/${encodeURIComponent(route.lessonId)}${qs}`;
    }
    case 'assessment': {
      const params = new URLSearchParams();
      if (route.mode) params.set('mode', route.mode);
      if (route.subjectId) params.set('subject', route.subjectId);
      if (route.lessonId) params.set('lesson', route.lessonId);
      if (route.skillId) params.set('skill', route.skillId);
      const qs = params.toString();
      return `#/assessment${qs ? `?${qs}` : ''}`;
    }
    case 'mistakes':
      return `#/mistakes${route.subjectId ? `?subject=${encodeURIComponent(route.subjectId)}` : ''}`;
    case 'exam':
      return `#/exam${route.subjectId ? `?subject=${encodeURIComponent(route.subjectId)}` : ''}`;
    case 'lab':
      return `#/lab${route.tab && route.tab !== 'converter' ? `?tab=${route.tab}` : ''}`;
    case 'schedule':
      return '#/schedule';
    case 'rescue':
      return `#/subject/${encodeURIComponent(route.subjectId)}/rescue`;
    case 'duel':
      return `#/duel/${encodeURIComponent(route.payload)}`;
  }
}

export function navigateTo(route: RouteView): void {
  const target = buildHash(route);
  if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function useHashRoute(): {
  route: RouteView;
  navigate: (route: RouteView) => void;
} {
  const [route, setRoute] = useState<RouteView>(() =>
    parseHash(typeof window !== 'undefined' ? window.location.hash : '#/')
  );

  useEffect(() => {
    const normalizeLegacyExplore = () => {
      if (isLegacyExploreHash(window.location.hash)) {
        window.history.replaceState(null, '', '#/');
      }
    };
    normalizeLegacyExplore();

    const onHashChange = () => {
      if (isLegacyExploreHash(window.location.hash)) {
        window.history.replaceState(null, '', '#/');
        setRoute({ name: 'home' });
      } else {
        setRoute(parseHash(window.location.hash));
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: RouteView) => {
    navigateTo(next);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return { route, navigate };
}
