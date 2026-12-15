const sizes = {
  sm: 'w-32',
  md: 'w-36 sm:w-44',
  lg: 'w-56 sm:w-64',
};

export function BrandLogo({ dark = false, size = 'md', compact = false }: {
  dark?: boolean;
  size?: keyof typeof sizes;
  compact?: boolean;
}) {
  return (
    <span className="inline-flex shrink-0 items-center align-middle select-none">
      {compact && (
        <img src="/images/garunyaan-icon.svg" alt="GarunYaan" width={38} height={38}
          className="sm:hidden rounded-[23%] ring-1 ring-white/20" />
      )}
      <img
        src={dark ? '/images/garunyaan-logo-dark.svg' : '/images/garunyaan-logo-light.svg'}
        alt="GarunYaan"
        width={1374}
        height={334}
        className={`h-auto ${sizes[size]} ${compact ? 'hidden sm:block' : 'block'}`}
      />
    </span>
  );
}
