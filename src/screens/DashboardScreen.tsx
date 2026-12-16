import React from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useLab } from '../context/LabContext';
import {
  ActionButton,
  RolePill,
  SectionCard,
  StatusBadge,
} from '../components/CommonUI';
import { COLORS } from '../theme/colors';
import { isLowStock } from '../utils/labHelpers';
import { RootTabParamList } from '../navigation/AppNavigator';

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const { state, currentUser, users, setCurrentUserId, clearAllData } =
    useLab();

  const lowStockItems = state.inventory.filter(isLowStock);
  const activeLoans = state.loans.filter((l) => !l.returned);
  const openIncidents = state.incidents.filter((i) => i.status !== 'Resuelta');
  const freeWorkstations = state.workstations.filter(
    (w) => w.status === 'libre'
  ).length;
  const brokenWorkstations = state.workstations.filter(
    (w) => w.status === 'averiado'
  ).length;

  const handleReset = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('¿Borrar todos los datos? No se puede deshacer.')) {
        clearAllData();
      }
      return;
    }
    Alert.alert(
      'Borrar todos los datos',
      'Se eliminarán turnos, reservas, inventario, préstamos e incidencias, y los puestos quedarán libres. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: () => {
            clearAllData();
          },
        },
      ]
    );
  };

  const roleCapabilities = {
    admin:
      'Control total: gestionar turnos fijos, ajustar aforo libre, alta/baja/edición de inventario, préstamos, asignar puestos y abrir/cerrar partes de reparación.',
    profesor:
      'Gestión docente: crear/editar turnos fijos, registrar préstamos/defectuosos, definir material necesario por asignatura, asignar puestos y notificar incidencias.',
    alumno:
      'Uso de laboratorio: consultar horario semanal, reservar/cancelar plaza en acceso libre, consultar disponibilidad de material y notificar incidencias en puestos.',
  }[currentUser.role];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Cabecera de usuario activo y selector de rol */}
      <SectionCard style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroTitleWrap}>
            <Text style={styles.heroEyebrow}>LABORATORIO DE ELECTRÓNICA</Text>
            <Text style={styles.heroName}>{currentUser.name}</Text>
            <Text style={styles.heroDetail}>{currentUser.detail}</Text>
          </View>
          <RolePill role={currentUser.role} />
        </View>

        <View style={styles.permissionBox}>
          <Ionicons
            name="information-circle"
            size={16}
            color={COLORS.primary}
          />
          <Text style={styles.permissionText}>{roleCapabilities}</Text>
        </View>

        <Text style={styles.switchLabel}>
          Cambiar usuario / rol (modo demo):
        </Text>
        <View style={styles.userList}>
          {users.map((user) => {
            const selected = user.id === currentUser.id;
            return (
              <TouchableOpacity
                key={user.id}
                onPress={() => setCurrentUserId(user.id)}
                style={[styles.userChip, selected && styles.userChipActive]}
              >
                <Text
                  style={[
                    styles.userChipName,
                    selected && styles.userChipNameActive,
                  ]}
                >
                  {user.name}
                </Text>
                <Text
                  style={[
                    styles.userChipRole,
                    selected && styles.userChipRoleActive,
                  ]}
                >
                  {user.role === 'admin'
                    ? 'Admin'
                    : user.role === 'profesor'
                      ? 'Profesor'
                      : 'Alumno'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SectionCard>

      {/* Indicadores principales */}
      <Text style={styles.sectionTitle}>Resumen del laboratorio</Text>
      <View style={styles.kpiGrid}>
        <TouchableOpacity
          style={[styles.kpiCard, { borderLeftColor: COLORS.primary }]}
          onPress={() => navigation.navigate('Turnos')}
        >
          <Ionicons name="calendar" size={20} color={COLORS.primary} />
          <Text style={styles.kpiValue}>{state.shifts.length}</Text>
          <Text style={styles.kpiLabel}>Turnos semanales</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.kpiCard, { borderLeftColor: COLORS.info }]}
          onPress={() => navigation.navigate('AccesoLibre')}
        >
          <Ionicons name="time" size={20} color={COLORS.info} />
          <Text style={styles.kpiValue}>{state.reservations.length}</Text>
          <Text style={styles.kpiLabel}>Reservas libres</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.kpiCard, { borderLeftColor: COLORS.warning }]}
          onPress={() => navigation.navigate('Inventario')}
        >
          <Ionicons name="alert-circle" size={20} color={COLORS.warning} />
          <Text style={styles.kpiValue}>{lowStockItems.length}</Text>
          <Text style={styles.kpiLabel}>Alertas stock bajo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.kpiCard, { borderLeftColor: COLORS.success }]}
          onPress={() => navigation.navigate('Puestos')}
        >
          <Ionicons name="hardware-chip" size={20} color={COLORS.success} />
          <Text style={styles.kpiValue}>
            {freeWorkstations}/{state.workstations.length}
          </Text>
          <Text style={styles.kpiLabel}>Puestos libres</Text>
        </TouchableOpacity>
      </View>

      {/* Alertas activas */}
      <Text style={styles.sectionTitle}>Avisos y estado operativo</Text>
      <SectionCard>
        <View style={styles.alertRow}>
          <View style={styles.alertLeft}>
            <Ionicons name="cube" size={18} color={COLORS.warning} />
            <Text style={styles.alertText}>
              {lowStockItems.length} material(es) con stock bajo ·{' '}
              {activeLoans.length} préstamo(s) activos
            </Text>
          </View>
          <TouchableOpacity
            hitSlop={12}
            onPress={() => navigation.navigate('Inventario')}
          >
            <Text style={styles.linkText}>Ver</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        <View style={styles.alertRow}>
          <View style={styles.alertLeft}>
            <Ionicons name="construct" size={18} color={COLORS.danger} />
            <Text style={styles.alertText}>
              {openIncidents.length} incidencia(s) abiertas ·{' '}
              {brokenWorkstations} puesto(s) averiados
            </Text>
          </View>
          <TouchableOpacity
            hitSlop={12}
            onPress={() => navigation.navigate('Puestos')}
          >
            <Text style={styles.linkText}>Revisar</Text>
          </TouchableOpacity>
        </View>

        {lowStockItems.length > 0 ? (
          <>
            <View style={styles.divider} />
            <Text style={styles.subListTitle}>Materiales en aviso:</Text>
            <View style={styles.tagsWrap}>
              {lowStockItems.map((item) => (
                <StatusBadge
                  key={item.id}
                  label={`${item.name} (${item.availableQuantity} disp.)`}
                  color={COLORS.warning}
                  bgColor={COLORS.warningLight}
                />
              ))}
            </View>
          </>
        ) : null}
      </SectionCard>

      {/* Persistencia y utilidades */}
      <SectionCard style={styles.footerCard}>
        <View style={styles.footerHeader}>
          <Ionicons name="save-outline" size={18} color={COLORS.primary} />
          <Text style={styles.footerTitle}>Persistencia local activa</Text>
        </View>
        <Text style={styles.footerSubtitle}>
          Todos los cambios se guardan automáticamente en el dispositivo con
          AsyncStorage.
        </Text>
        {currentUser.role === 'admin' ? (
          <ActionButton
            title="Borrar todos los datos"
            variant="danger"
            icon="trash-outline"
            onPress={handleReset}
            compact
          />
        ) : null}
      </SectionCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  heroCard: {
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  heroTitleWrap: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.8,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  heroDetail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  permissionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    padding: 10,
    borderRadius: 10,
  },
  permissionText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 17,
    color: COLORS.primaryDark,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  userList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  userChip: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
  },
  userChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  userChipName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  userChipNameActive: {
    color: '#FFFFFF',
  },
  userChipRole: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  userChipRoleActive: {
    color: '#DBEAFE',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    gap: 4,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  kpiLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  alertLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  alertText: {
    fontSize: 13,
    color: COLORS.text,
    flex: 1,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 10,
  },
  subListTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  footerCard: {
    gap: 8,
  },
  footerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  footerSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
});
