interface SmartFlyLogoProps {
  customLogoUrl?: string | null;
  inverted?: boolean;
  showWordmark?: boolean;
  className?: string;
}

export function SmartFlyLogo({
  customLogoUrl,
  inverted = false,
  showWordmark = true,
  className = '',
}: SmartFlyLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {customLogoUrl ? (
        <img
          src={customLogoUrl}
          alt="Smart Fly logo"
          className="h-8 w-auto max-w-[120px] object-contain rounded-sm"
        />
      ) : (
        <svg
          width="30"
          height="30"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            width="36"
            height="36"
            rx="8"
            fill={inverted ? '#FFFFFF' : '#0F172A'}
          />
          {/* Himalayan Twin Peak */}
          <path
            d="M5 27L13.5 14.5L19 22.5L23.5 17L31 27H5Z"
            fill={inverted ? '#CBD5E1' : '#334155'}
          />
          {/* Swept Smart Fly Delta Wing */}
          <path
            d="M7 18.5L29.5 8.5L20.5 22L17.5 17.2L7 18.5Z"
            fill="#C81E32"
          />
        </svg>
      )}
      {showWordmark && (
        <span
          className={`font-display text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0 ${
            inverted ? 'text-white' : 'text-slate-900'
          }`}
        >
          Smart Fly
        </span>
      )}
    </span>
  );
}
