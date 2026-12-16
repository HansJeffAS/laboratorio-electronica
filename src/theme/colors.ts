import { Platform } from 'react-native';

export const COLORS = {
  primary: '#0F4C81',      // Azul ingeniería UCJC / laboratorio
  primaryLight: '#E8F1FA',
  primaryDark: '#0A3358',
  accent: '#0EA5E9',
  background: '#F4F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  border: '#DCE4EE',
  text: '#102033',
  textSecondary: '#54667A',
  textMuted: '#8395A7',

  // Estados semánticos
  success: '#16A34A',
  successLight: '#DCFCE7',
  info: '#2563EB',
  infoLight: '#DBEAFE',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  purple: '#7C3AED',
  purpleLight: '#EDE9FE',
};

export const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F2544',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  android: {
    elevation: 2,
  },
  default: {
    shadowColor: '#0F2544',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
});
