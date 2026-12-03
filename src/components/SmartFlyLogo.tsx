interface SmartFlyLogoProps {
  customLogoUrl?: string | null;
  inverted?: boolean;
  showWordmark?: boolean;
  className?: string;
}

const DEFAULT_STAMP_LOGO_URL = '/shanti-flight-logo.png';

export function SmartFlyLogo({
  customLogoUrl,
  inverted = false,
  showWordmark = false,
  className = '',
}: SmartFlyLogoProps) {
  const logoSrc = customLogoUrl || DEFAULT_STAMP_LOGO_URL;

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <img
        src={logoSrc}
        alt="Shanti Flight Travel & Tours Pvt. Ltd. logo"
        className={`h-9 w-9 object-contain rounded-full shrink-0 ${
          inverted ? 'bg-white p-0.5' : ''
        }`}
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
