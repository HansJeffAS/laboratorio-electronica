import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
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
    secondary: {
      bg: COLORS.primaryLight,
      fg: COLORS.primary,
      border: COLORS.primaryLight,
    },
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

interface SheetProps {
  onClose: () => void;
  title: string;
  error?: string | null;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

// Must render inside the SafeAreaProvider of SheetModal to get the modal insets
const SheetContent: React.FC<SheetProps> = ({
  onClose,
  title,
  error,
  footer,
  children,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.sheetOverlay, { paddingTop: insets.top + 16 }]}
    >
      <View style={[styles.sheetCard, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Ionicons name="close" size={26} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
        {error ? <Text style={styles.sheetError}>{error}</Text> : null}
        {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
      </View>
    </KeyboardAvoidingView>
  );
};

// Bottom sheet shared by every form. On Android a modal is a separate window that
// can extend behind the system buttons even when the main screen does not, so it
// needs its own SafeAreaProvider to measure the space they take.
export const SheetModal: React.FC<SheetProps & { visible: boolean }> = ({
  visible,
  ...sheet
}) => (
  <Modal
    visible={visible}
    animationType="slide"
    transparent
    statusBarTranslucent
    navigationBarTranslucent
    onRequestClose={sheet.onClose}
  >
    <SafeAreaProvider>
      <SheetContent {...sheet} />
    </SafeAreaProvider>
  </Modal>
);

const styles = StyleSheet.create({
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 32, 56, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    flexShrink: 1,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  sheetTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  sheetScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  sheetContent: {
    paddingBottom: 12,
  },
  sheetError: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
    flexShrink: 1,
  },
  badgeText: {
    flexShrink: 1,
    fontSize: 12,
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
    paddingVertical: 12,
    minHeight: 46,
    borderRadius: 10,
    borderWidth: 1,
  },
  buttonCompact: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
    borderRadius: 8,
  },
  buttonText: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
  },
  buttonTextCompact: {
    fontSize: 13,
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
