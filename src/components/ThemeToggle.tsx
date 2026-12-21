import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';

interface ThemeToggleProps {
  className?: string;
}

/**
 * Compact Dark / Light theme toggle button matching the header icon controls.
 */
export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const label = isDark ? t.nav.themeToggleToLight : t.nav.themeToggleToDark;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      aria-pressed={!isDark}
      className={`theme-toggle-btn inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-white/[0.09] bg-[#0F1624]/90 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#06B6D4]/45 transition-colors cursor-pointer shrink-0 ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#FBBF24] transition-transform duration-200 hover:rotate-12" aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4 text-[#0E7490] transition-transform duration-200 hover:-rotate-12" aria-hidden="true" />
      )}
    </button>
  );
}
