import React from 'react';

export function BrandLogo({
  dark = false,
  heightClass = 'h-9',
}: {
  dark?: boolean;
  heightClass?: string;
}) {
  return (
    <img
      src={dark ? '/images/garunyaan-logo-dark.png' : '/images/garunyaan-logo-light.png'}
      alt="GarunYaan"
      className={`${heightClass} w-auto object-contain select-none`}
    />
  );
}
