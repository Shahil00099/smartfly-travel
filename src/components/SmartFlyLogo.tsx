interface SmartFlyLogoProps {
  customLogoUrl?: string | null;
  inverted?: boolean;
  showWordmark?: boolean;
  className?: string;
}

const DEFAULT_LOGO_URL = '/smartfly-logo.png';

export function SmartFlyLogo({
  customLogoUrl,
  inverted = false,
  showWordmark = true,
  className = '',
}: SmartFlyLogoProps) {
  const activeLogoUrl = customLogoUrl || DEFAULT_LOGO_URL;

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <img
        src={activeLogoUrl}
        alt="Smart Fly logo"
        className="h-8 w-auto max-w-[120px] object-contain rounded-sm"
      />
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
