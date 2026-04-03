import { GuideTheme } from '../types';

export const defaultTheme: GuideTheme = {
  backdropColor: '#000000',
  backdropOpacity: 0.5,
  modalBackgroundColor: '#FFFFFF',
  modalBorderRadius: 16,
  modalMaxWidth: 340,
  modalPadding: 24,
  titleColor: '#111827',
  titleFontSize: 20,
  bodyColor: '#4B5563',
  bodyFontSize: 16,
  primaryButtonBackgroundColor: '#2563EB',
  primaryButtonTextColor: '#FFFFFF',
  secondaryButtonBackgroundColor: '#F3F4F6',
  secondaryButtonTextColor: '#374151',
  linkButtonTextColor: '#2563EB',
};

export function mergeTheme(overrides?: Partial<GuideTheme>): GuideTheme {
  if (!overrides) return defaultTheme;
  return { ...defaultTheme, ...overrides };
}
