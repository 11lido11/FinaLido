interface BrandLogoProps {
  showByline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ showByline = false, size = 'md' }: BrandLogoProps) {
  const iconClass =
    size === 'lg'
      ? 'w-10 h-10 rounded-xl'
      : 'w-8 h-8 sm:w-9 sm:h-9 rounded-lg';

  const wordmarkClass =
    size === 'lg'
      ? 'text-2xl font-extrabold tracking-tight'
      : size === 'sm'
      ? 'text-base font-bold tracking-tight'
      : 'text-lg font-extrabold tracking-tight';

  return (
    <span className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <img
        src="/logo-icon.png"
        alt="FINALIDO"
        width={36}
        height={36}
        className={`${iconClass} object-cover ring-1 ring-white/10 shrink-0 transition-shadow duration-200 group-hover:ring-[#22D3EE]/50 group-hover:shadow-[0_0_16px_-2px_rgba(34,211,238,0.5),0_0_12px_-3px_rgba(16,185,129,0.4)]`}
      />
      <span className={`${wordmarkClass} font-display ltr-isolate text-[#F8FAFC]`}>FINALIDO</span>
      {showByline && (
        <span className="ltr-isolate text-xs font-medium text-[#94A3B8] border-l border-white/[0.12] pl-2.5">
          by LIDO
        </span>
      )}
    </span>
  );
}
