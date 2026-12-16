// Client style: navy navigation, royal-blue actions, soft blue-grey page, white rounded cards, Inter type.
export const colors = {
  primary: '#1D4ED8',
  primaryDark: '#1E3A8A',
  primarySoft: '#E3EBFF',
  navy: '#0B1A47',
  navyActive: '#1E40AF',
  navyMuted: '#93A3C8',
  accent: '#DC2626',
  accentSoft: '#FDE8E8',
  purple: '#7C3AED',
  purpleSoft: '#EFE9FE',
  teal: '#0891B2',
  tealSoft: '#E0F4F8',
  bg: '#EDF1F8',
  card: '#FFFFFF',
  tableHead: '#F6F8FC',
  text: '#0B1739',
  muted: '#55657F',
  placeholder: '#94A3B8',
  border: '#E1E7F0',
  success: '#15803D',
  successSoft: '#E5F6EB',
  warning: '#B45309',
  warningSoft: '#FEF3E2',
  danger: '#B91C1C',
  neutralSoft: '#EEF1F6',
};

// Inter, one family per weight (Android ignores fontWeight on custom fonts).
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
};

// Colours for list dots, in order (like the client's category table).
export const dotColors = ['#2563EB', '#0891B2', '#7C3AED', '#DB2777', '#EA580C', '#16A34A', '#CA8A04', '#475569'];

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
export const space = (n: number) => n * 4;

export const statusColors: Record<string, { fg: string; bg: string }> = {
  applied: { fg: colors.primary, bg: colors.primarySoft },
  reviewed: { fg: colors.warning, bg: colors.warningSoft },
  shortlisted: { fg: colors.success, bg: colors.successSoft },
  hired: { fg: colors.success, bg: colors.successSoft },
  rejected: { fg: colors.danger, bg: colors.accentSoft },
  requested: { fg: colors.warning, bg: colors.warningSoft },
  confirmed: { fg: colors.success, bg: colors.successSoft },
  declined: { fg: colors.danger, bg: colors.accentSoft },
  cancelled: { fg: colors.muted, bg: colors.neutralSoft },
  open: { fg: colors.success, bg: colors.successSoft },
  active: { fg: colors.success, bg: colors.successSoft },
  closed: { fg: colors.muted, bg: colors.neutralSoft },
};
