/**
 * Design tokens — the single source of truth for color, type, and touch sizing.
 *
 * Per project constraints (CLAUDE.md): always import from here, never hardcode
 * colors. No purple/indigo, no glassmorphism, no generic AI-SaaS look.
 */

export const colors = {
  background: '#F4EFE6',
  surface: '#FFFFFF',
  ink: '#1C1B19',
  inkMuted: '#4A463E',
  clay: '#B0552E',
  clayDark: '#8A3F1F',
  slate: '#3D5A5B',
  slateDark: '#2A4041',
  attention: '#C98A3E',
  attentionBg: '#FBF0DE',
  steady: '#3D5F58',
  steadyBg: '#EAF1EF',
};

export const typography = {
  fontFamily: 'AtkinsonHyperlegible-Regular',
  fontFamilyBold: 'AtkinsonHyperlegible-Bold',
  elder: {
    body: 22,
    label: 26,
    headline: 36,
  },
  caregiver: {
    body: 15,
    label: 13,
    headline: 24,
  },
};

export const touchTarget = {
  minimum: 56,
  comfortable: 88,
  spacing: 16,
};
