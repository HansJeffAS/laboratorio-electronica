import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLab } from '../context/LabContext';
import { COLORS } from '../theme/colors';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ShiftsScreen } from '../screens/ShiftsScreen';
import { FreeAccessScreen } from '../screens/FreeAccessScreen';
import { InventoryScreen } from '../screens/InventoryScreen';
import { WorkstationsScreen } from '../screens/WorkstationsScreen';

export type RootTabParamList = {
  Inicio: undefined;
  Turnos: undefined;
  AccesoLibre: undefined;
  Inventario: undefined;
  Puestos: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const HeaderRoleBadge: React.FC = () => {
  const { currentUser } = useLab();
  const label =
    currentUser.role === 'admin'
      ? 'Admin'
      : currentUser.role === 'profesor'
        ? 'Profesor'
        : 'Alumno';
  return (
    <View style={styles.headerBadge}>
      <Text style={styles.headerBadgeText}>{label}</Text>
    </View>
  );
};

export const AppNavigator: React.FC = () => {
  const { isLoading } = useLab();
  const insets = useSafeAreaInsets();

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loaderText}>Cargando laboratorio...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '800', fontSize: 17 },
          headerRight: () => <HeaderRoleBadge />,
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarHideOnKeyboard: true,
          tabBarAllowFontScaling: false,
          tabBarStyle: {
            backgroundColor: COLORS.surface,
            borderTopColor: COLORS.border,
            // The system bar inset is added so the tabs are never covered
            height: 58 + insets.bottom,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '700',
          },
          tabBarIcon: ({ color, size, focused }) => {
            const iconMap: Record<
              keyof RootTabParamList,
              {
                active: keyof typeof Ionicons.glyphMap;
                inactive: keyof typeof Ionicons.glyphMap;
              }
            > = {
              Inicio: { active: 'home', inactive: 'home-outline' },
              Turnos: { active: 'calendar', inactive: 'calendar-outline' },
              AccesoLibre: { active: 'time', inactive: 'time-outline' },
              Inventario: { active: 'cube', inactive: 'cube-outline' },
              Puestos: {
                active: 'hardware-chip',
                inactive: 'hardware-chip-outline',
              },
            };
            const icons = iconMap[route.name];
            return (
              <Ionicons
                name={focused ? icons.active : icons.inactive}
                size={size}
                color={color}
              />
            );
          },
        })}
      >
        <Tab.Screen
          name="Inicio"
          component={DashboardScreen}
          options={{ title: 'Lab Electrónica', tabBarLabel: 'Inicio' }}
        />
        <Tab.Screen
          name="Turnos"
          component={ShiftsScreen}
          options={{ title: 'Turnos Docentes', tabBarLabel: 'Turnos' }}
        />
        <Tab.Screen
          name="AccesoLibre"
          component={FreeAccessScreen}
          options={{ title: 'Acceso Libre', tabBarLabel: 'Acceso' }}
        />
        <Tab.Screen
          name="Inventario"
          component={InventoryScreen}
          options={{ title: 'Inventario' }}
        />
        <Tab.Screen
          name="Puestos"
          component={WorkstationsScreen}
          options={{ title: 'Puestos de Trabajo', tabBarLabel: 'Puestos' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    gap: 10,
  },
  loaderText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  headerBadge: {
    marginRight: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
