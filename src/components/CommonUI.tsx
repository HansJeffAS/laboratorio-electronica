import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CARD_SHADOW, COLORS } from '../theme/colors';
import { UserRole } from '../types/lab';

export const StatusBadge: React.FC<{
  label: string;
  color: string;
  bgColor: string;
  icon?: keyof typeof Ionicons.glyphMap;
}> = ({ label, color, bgColor, icon }) => (
  <View style={[styles.badge, { backgroundColor: bgColor }]}>
    {icon ? <Ionicons name={icon} size={12} color={color} /> : null}
    <Text style={[styles.badgeText, { color }]}>{label}</Text>
  </View>
);

export const RolePill: React.FC<{ role: UserRole }> = ({ role }) => {
  const config = {
    admin: {
      label: 'Administrador',
      color: COLORS.purple,
      bg: COLORS.purpleLight,
      icon: 'shield-checkmark' as const,
    },
    profesor: {
      label: 'Profesor',
      color: COLORS.primary,
      bg: COLORS.primaryLight,
      icon: 'school' as const,
    },
    alumno: {
      label: 'Alumno',
      color: COLORS.success,
      bg: COLORS.successLight,
      icon: 'person' as const,
    },
  }[role];

  return (
    <StatusBadge
      label={config.label}
      color={config.color}
      bgColor={config.bg}
      icon={config.icon}
    />
  );
};

export const SectionCard: React.FC<{
  children: React.ReactNode;
  style?: ViewStyle;
}> = ({ children, style }) => (
  <View style={[styles.card, CARD_SHADOW, style]}>{children}</View>
);

export const ActionButton: React.FC<{
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'warning';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  compact?: boolean;
  style?: ViewStyle;
}> = ({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  compact = false,
  style,
}) => {
  const palette = {
    primary: { bg: COLORS.primary, fg: '#FFFFFF', border: COLORS.primary },
    secondary: { bg: COLORS.primaryLight, fg: COLORS.primary, border: COLORS.primaryLight },
    danger: { bg: COLORS.dangerLight, fg: COLORS.danger, border: '#FECACA' },
    success: { bg: COLORS.success, fg: '#FFFFFF', border: COLORS.success },
    warning: { bg: COLORS.warningLight, fg: COLORS.warning, border: '#FDE68A' },
  }[variant];

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        compact && styles.buttonCompact,
        {
          backgroundColor: disabled ? '#E2E8F0' : palette.bg,
          borderColor: disabled ? '#CBD5E1' : palette.border,
        },
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={compact ? 14 : 16}
          color={disabled ? '#94A3B8' : palette.fg}
        />
      ) : null}
      <Text
        style={[
          styles.buttonText,
          compact && styles.buttonTextCompact,
          { color: disabled ? '#94A3B8' : palette.fg },
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
};

export const EmptyState: React.FC<{
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}> = ({ icon, title, subtitle }) => (
  <View style={styles.emptyContainer}>
    <View style={styles.emptyIconWrap}>
      <Ionicons name={icon} size={28} color={COLORS.textMuted} />
    </View>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptySubtitle}>{subtitle}</Text>
  </View>
);

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  buttonCompact: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  buttonTextCompact: {
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
});
