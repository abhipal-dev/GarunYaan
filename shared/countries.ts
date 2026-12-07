export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'IN', name: 'India', dialCode: '+91' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966' },
  { code: 'SG', name: 'Singapore', dialCode: '+65' },
  { code: 'US', name: 'United States', dialCode: '+1' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { code: 'AU', name: 'Australia', dialCode: '+61' },
  { code: 'CA', name: 'Canada', dialCode: '+1' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60' },
  { code: 'QA', name: 'Qatar', dialCode: '+974' },
  { code: 'OM', name: 'Oman', dialCode: '+968' },
  { code: 'DE', name: 'Germany', dialCode: '+49' },
  { code: 'NP', name: 'Nepal', dialCode: '+977' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880' },
  { code: 'LK', name: 'Sri Lanka', dialCode: '+94' },
];

export function findCountryByCode(code?: string): CountryOption {
  const upper = (code || 'IN').trim().toUpperCase();
  return COUNTRY_OPTIONS.find((c) => c.code === upper) ?? COUNTRY_OPTIONS[0];
}
