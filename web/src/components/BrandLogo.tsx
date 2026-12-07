import React from 'react';

export function BrandLogo({
  dark = false,
  pill = false,
  size = 'md',
}: {
  dark?: boolean;
  pill?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const markSize = size === 'lg' ? 'h-9 w-auto' : size === 'sm' ? 'h-6 w-auto' : 'h-8 w-auto';
  const textSize =
    size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-[19px]';

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/images/garunyaan-mark.png"
        alt=""
        className={`${markSize} object-contain shrink-0`}
      />
      <span
        className={`font-display font-extrabold ${textSize} tracking-[-0.03em] leading-none ${
          dark && !pill ? 'text-white' : 'text-[#0B1633]'
        }`}
      >
        Garun<span className="text-[#FF7A00]">Yaan</span>
      </span>
    </span>
  );

  if (pill) {
    return (
      <span className="inline-flex items-center px-3.5 py-2 rounded-lg bg-white shadow-sm">
        {content}
      </span>
    );
  }

  return content;
}
