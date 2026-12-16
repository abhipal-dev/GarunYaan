'use client';

import React from 'react';
import { COUNTRY_OPTIONS } from '@shared/countries';

interface CountryPhoneFieldProps {
  country: string;
  onCountryChange: (code: string) => void;
  phone: string;
  onPhoneChange: (val: string) => void;
  label?: string;
  requiredPhone?: boolean;
  compact?: boolean;
}

export function CountryPhoneField({
  country,
  onCountryChange,
  phone,
  onPhoneChange,
  label = 'Country & Mobile Number',
  requiredPhone = false,
  compact = false,
}: CountryPhoneFieldProps) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-ink">
        {label}{' '}
        {!requiredPhone && <span className="text-subtle font-normal">(optional, saved on profile)</span>}
      </label>
      <div className="flex rounded-xl border border-line overflow-hidden bg-surface transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-3 focus-within:ring-[var(--ring)]">
        <select
          aria-label="Country"
          value={country}
          onChange={(e) => onCountryChange(e.target.value)}
          className={`bg-canvas border-r border-line text-ink font-medium outline-none shrink-0 ${
            compact ? 'px-2 py-2 text-xs max-w-[118px]' : 'px-2.5 py-2.5 text-xs sm:text-sm max-w-[140px]'
          }`}
        >
          {COUNTRY_OPTIONS.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} ({c.dialCode}) {c.name}
            </option>
          ))}
        </select>
        <input
          type="tel"
          inputMode="tel"
          required={requiredPhone}
          placeholder="Phone number"
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          className={`flex-1 min-w-0 text-ink outline-none bg-surface ${
            compact ? 'px-2.5 py-2 text-xs sm:text-sm' : 'px-3 py-2.5 text-sm'
          }`}
        />
      </div>
    </div>
  );
}
