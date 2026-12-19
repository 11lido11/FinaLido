interface BrandLogoProps {
  showByline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ showByline = false, size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'lg' ? 36 : size === 'sm' ? 24 : 28;
  const wordmarkClass =
    size === 'lg'
      ? 'text-2xl font-extrabold tracking-tight'
      : size === 'sm'
      ? 'text-base font-bold tracking-tight'
      : 'text-lg font-extrabold tracking-tight';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="8" fill="#1E293B" stroke="#334155" strokeWidth="1" />
        {/* Sleek geometric F + forward arrow */}
        <path
          d="M10 9H25L21.5 14H14.5V16.8H22.5L26 20L22.5 23.2H19L19 20.5H14.5V27H10V9Z"
          fill="#2563EB"
        />
        <path
          d="M20.5 15.8L25.5 20L20.5 24.2"
          stroke="#F8FAFC"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`${wordmarkClass} text-[#F8FAFC]`}>FINALIDO</span>
      {showByline && (
        <span className="text-xs font-medium text-[#94A3B8] border-l border-[#334155] pl-2.5">
          by LIDO
        </span>
      )}
    </span>
  );
}
