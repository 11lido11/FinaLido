import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export const THEME_STORAGE_KEY = 'finalido_v1_theme';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors (private mode)
  }
  return 'dark';
}

let themeSwitchRaf1 = 0;
let themeSwitchRaf2 = 0;

function applyDocumentTheme(theme: ThemeMode, disableTransitions = false) {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;

  if (disableTransitions) {
    window.cancelAnimationFrame(themeSwitchRaf1);
    window.cancelAnimationFrame(themeSwitchRaf2);
    html.classList.add('theme-switching');
  }

  html.classList.toggle('dark', theme === 'dark');
  html.dataset.theme = theme;
  html.style.colorScheme = theme;

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = theme === 'light' ? '#F4F7FB' : '#070B14';
  }

  if (disableTransitions) {
    // Lift the kill-switch after the browser paints the flipped frame (double-rAF).
    themeSwitchRaf1 = window.requestAnimationFrame(() => {
      themeSwitchRaf2 = window.requestAnimationFrame(() => {
        html.classList.remove('theme-switching');
      });
    });
  }
}

function persistThemeAsync(theme: ThemeMode) {
  const write = () => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore quota / privacy errors
    }
  };
  if (typeof window !== 'undefined') {
    const win = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(write);
    } else {
      globalThis.setTimeout(write, 0);
    }
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const initial = readInitialTheme();
    applyDocumentTheme(initial, false);
    return initial;
  });

  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(themeSwitchRaf1);
      window.cancelAnimationFrame(themeSwitchRaf2);
      document.documentElement.classList.remove('theme-switching');
    };
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    applyDocumentTheme(next, true);
    persistThemeAsync(next);
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
    applyDocumentTheme(next, true);
    persistThemeAsync(next);
    setThemeState(next);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
