import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLab } from '../context/LabContext';
import {
  ActionButton,
  EmptyState,
  SectionCard,
  StatusBadge,
} from '../components/CommonUI';
import { COLORS } from '../theme/colors';
import { DAYS_OF_WEEK, DayOfWeek, TIME_SLOTS } from '../types/lab';
import { FreeAccessSlot, getFreeSlotsForDay } from '../utils/labHelpers';

export const FreeAccessScreen: React.FC = () => {
  const {
    state,
    currentUser,
    createReservation,
    cancelReservation,
    updateMaxCapacity,
  } = useLab();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Lunes');
  const [bookingSlot, setBookingSlot] = useState<FreeAccessSlot | null>(null);
  const [selectedWsId, setSelectedWsId] = useState<string | undefined>(undefined);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [capacityModalVisible, setCapacityModalVisible] = useState(false);
  const [capacityInput, setCapacityInput] = useState(String(state.maxCapacity));

  const isAdmin = currentUser.role === 'admin';
  const canReserve = currentUser.role === 'alumno' || currentUser.role === 'admin';

  const freeSlots = useMemo(
    () =>
      getFreeSlotsForDay(
        selectedDay,
        state.shifts,
        state.reservations,
        state.maxCapacity
      ),
    [selectedDay, state.shifts, state.reservations, state.maxCapacity]
  );

  const myReservations = useMemo(
    () => state.reservations.filter((r) => r.studentId === currentUser.id),
    [state.reservations, currentUser.id]
  );

  const openBookingModal = (slot: FreeAccessSlot) => {
    setBookingSlot(slot);
    setSelectedWsId(undefined);
    setBookingError(null);
  };

  const confirmBooking = () => {
    if (!bookingSlot) return;
    const res = createReservation({
      day: bookingSlot.day,
      startTime: bookingSlot.startTime,
      endTime: bookingSlot.endTime,
      workstationId: selectedWsId,
    });
    if (!res.ok) {
      setBookingError(res.message ?? 'No se pudo realizar la reserva.');
      return;
    }
    setBookingSlot(null);
  };

  const handleCancel = (reservationId: string, label: string) => {
    if (Platform.OS === 'web') {
      cancelReservation(reservationId);
      return;
    }
    Alert.alert('Cancelar reserva', `¿Cancelar la reserva (${label})?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Sí, cancelar',
        style: 'destructive',
        onPress: () => cancelReservation(reservationId),
      },
    ]);
  };

  const handleSaveCapacity = () => {
    const parsed = parseInt(capacityInput, 10);
    const res = updateMaxCapacity(parsed);
    if (!res.ok) {
      if (Platform.OS !== 'web') {
        Alert.alert('Aforo inválido', res.message ?? 'Valor incorrecto');
      }
      return;
    }
    setCapacityModalVisible(false);
  };

  const availableWorkstationsForSlot = useMemo(() => {
    if (!bookingSlot) return [];
    const takenIds = new Set(
      bookingSlot.reservations
        .map((r) => r.workstationId)
        .filter(Boolean) as string[]
    );
    return state.workstations.filter(
      (ws) => ws.status !== 'averiado' && !takenIds.has(ws.id)
    );
  }, [bookingSlot, state.workstations]);

  const renderSlotCard = ({ item }: { item: FreeAccessSlot }) => {
    const userReservation = item.reservations.find(
      (r) => r.studentId === currentUser.id
    );
    const ratio = Math.min(1, item.occupiedCount / Math.max(1, item.maxCapacity));

    return (
      <SectionCard style={styles.slotCard}>
        <View style={styles.slotTop}>
          <View style={styles.slotTimeWrap}>
            <Ionicons name="time-outline" size={16} color={COLORS.primary} />
            <Text style={styles.slotTime}>{item.label}</Text>
          </View>

          {item.isFull ? (
            <StatusBadge
              label="Aforo completo"
              color={COLORS.danger}
              bgColor={COLORS.dangerLight}
              icon="lock-closed"
            />
          ) : (
            <StatusBadge
              label={`${item.maxCapacity - item.occupiedCount} plazas libres`}
              color={COLORS.success}
              bgColor={COLORS.successLight}
              icon="checkmark-circle"
            />
          )}
        </View>

        {/* Barra de aforo */}
        <View style={styles.capacityRow}>
          <Text style={styles.capacityLabel}>
            Ocupación: {item.occupiedCount} / {item.maxCapacity} plazas
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${ratio * 100}%`,
                  backgroundColor: item.isFull
                    ? COLORS.danger
                    : ratio >= 0.75
                    ? COLORS.warning
                    : COLORS.success,
                },
              ]}
            />
          </View>
        </View>

        {/* Lista de reservas en esta franja */}
        {item.reservations.length > 0 ? (
          <View style={styles.resList}>
            {item.reservations.map((r) => {
              const ws = state.workstations.find((w) => w.id === r.workstationId);
              const canCancelThis =
                r.studentId === currentUser.id || isAdmin;
              return (
                <View key={r.id} style={styles.resRow}>
                  <View style={styles.resInfo}>
                    <Text style={styles.resName}>
                      {r.studentName}
                      {r.studentId === currentUser.id ? ' (Tú)' : ''}
                    </Text>
                    <Text style={styles.resWs}>
                      {ws ? `Puesto ${ws.code}` : 'Plaza sin puesto fijo'}
                    </Text>
                  </View>
                  {canCancelThis ? (
                    <TouchableOpacity
                      onPress={() =>
                        handleCancel(r.id, `${item.day} ${item.label}`)
                      }
                    >
                      <Text style={styles.cancelLink}>Cancelar</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.slotActions}>
          {userReservation ? (
            <ActionButton
              title="Cancelar mi reserva"
              variant="danger"
              icon="close-circle-outline"
              compact
              onPress={() =>
                handleCancel(userReservation.id, `${item.day} ${item.label}`)
              }
            />
          ) : canReserve ? (
            <ActionButton
              title={item.isFull ? 'Sin plazas' : 'Reservar plaza / puesto'}
              icon="add-circle-outline"
              disabled={item.isFull}
              compact
              onPress={() => openBookingModal(item)}
            />
          ) : (
            <Text style={styles.profNote}>
              Vista informativa (solo alumnos/admin reservan acceso libre)
            </Text>
          )}
        </View>
      </SectionCard>
    );
  };

  return (
    <View style={styles.container}>
      {/* Banner superior de aforo y configuración */}
      <View style={styles.headerBanner}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>
            Franjas sin clase · Aforo máx. {state.maxCapacity} plazas
          </Text>
          <Text style={styles.headerSub}>
            {TIME_SLOTS.length - freeSlots.length} franja(s) ocupada(s) por docencia el {selectedDay}
          </Text>
        </View>
        {isAdmin ? (
          <ActionButton
            title="Aforo"
            icon="settings-outline"
            variant="secondary"
            compact
            onPress={() => {
              setCapacityInput(String(state.maxCapacity));
              setCapacityModalVisible(true);
            }}
          />
        ) : null}
      </View>

      {/* Selector de día */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.daysBar}
        contentContainerStyle={styles.daysBarContent}
      >
        {DAYS_OF_WEEK.map((d) => {
          const count = getFreeSlotsForDay(
            d,
            state.shifts,
            state.reservations,
            state.maxCapacity
          ).length;
          const active = d === selectedDay;
          return (
            <TouchableOpacity
              key={d}
              onPress={() => setSelectedDay(d)}
              style={[styles.dayChip, active && styles.dayChipActive]}
            >
              <Text
                style={[
                  styles.dayChipText,
                  active && styles.dayChipTextActive,
                ]}
              >
                {d}
              </Text>
              <Text
                style={[
                  styles.dayCount,
                  active && styles.dayCountActive,
                ]}
              >
                {count} franjas
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={freeSlots}
        keyExtractor={(item) => `${item.day}-${item.startTime}`}
        renderItem={renderSlotCard}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          myReservations.length > 0 ? (
            <SectionCard style={styles.myResCard}>
              <Text style={styles.myResTitle}>
                Mis reservas activas ({myReservations.length})
              </Text>
              {myReservations.map((res) => {
                const ws = state.workstations.find(
                  (w) => w.id === res.workstationId
                );
                return (
                  <View key={res.id} style={styles.myResRow}>
                    <Text style={styles.myResText}>
                      {res.day} {res.startTime}-{res.endTime}
                      {ws ? ` · ${ws.code}` : ' · Plaza general'}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        handleCancel(
                          res.id,
                          `${res.day} ${res.startTime}-${res.endTime}`
                        )
                      }
                    >
                      <Text style={styles.cancelLink}>Cancelar</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </SectionCard>
          ) : undefined
        }
        ListEmptyComponent={
          <EmptyState
            icon="school-outline"
            title={`Sin acceso libre el ${selectedDay}`}
            subtitle="Todas las franjas horarias del día están cubiertas por turnos docentes."
          />
        }
      />

      {/* Modal Reservar Plaza / Puesto */}
      <Modal
        visible={!!bookingSlot}
        animationType="slide"
        transparent
        onRequestClose={() => setBookingSlot(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reservar acceso libre</Text>
              <TouchableOpacity onPress={() => setBookingSlot(null)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {bookingSlot ? (
              <ScrollView>
                <Text style={styles.bookingMeta}>
                  {bookingSlot.day} · {bookingSlot.label}
                </Text>
                <Text style={styles.bookingSub}>
                  Titular: {currentUser.name}
                </Text>

                <Text style={styles.fieldLabel}>
                  Seleccionar puesto específico (opcional)
                </Text>
                <TouchableOpacity
                  onPress={() => setSelectedWsId(undefined)}
                  style={[
                    styles.wsOption,
                    !selectedWsId && styles.wsOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.wsOptionTitle,
                      !selectedWsId && styles.wsOptionTitleActive,
                    ]}
                  >
                    Plaza general (sin puesto asignado)
                  </Text>
                </TouchableOpacity>

                <View style={styles.wsGrid}>
                  {availableWorkstationsForSlot.map((ws) => {
                    const active = selectedWsId === ws.id;
                    return (
                      <TouchableOpacity
                        key={ws.id}
                        onPress={() => setSelectedWsId(ws.id)}
                        style={[
                          styles.wsPill,
                          active && styles.wsPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.wsPillCode,
                            active && styles.wsPillTextActive,
                          ]}
                        >
                          {ws.code}
                        </Text>
                        <Text
                          style={[
                            styles.wsPillBench,
                            active && styles.wsPillTextActive,
                          ]}
                        >
                          {ws.bench}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {bookingError ? (
                  <Text style={styles.errorText}>{bookingError}</Text>
                ) : null}

                <View style={styles.modalFooter}>
                  <ActionButton
                    title="Cancelar"
                    variant="secondary"
                    onPress={() => setBookingSlot(null)}
                    style={{ flex: 1 }}
                  />
                  <ActionButton
                    title="Confirmar reserva"
                    onPress={confirmBooking}
                    style={{ flex: 1 }}
                  />
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Modal Configurar Aforo Máximo (Admin) */}
      <Modal
        visible={capacityModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setCapacityModalVisible(false)}
      >
        <View style={styles.centerOverlay}>
          <View style={styles.smallModal}>
            <Text style={styles.modalTitle}>Configurar aforo máximo</Text>
            <Text style={styles.fieldLabel}>
              Número máximo de alumnos en acceso libre (1 - 50):
            </Text>
            <TextInput
              style={styles.input}
              value={capacityInput}
              onChangeText={setCapacityInput}
              keyboardType="number-pad"
            />
            <View style={styles.modalFooter}>
              <ActionButton
                title="Cancelar"
                variant="secondary"
                onPress={() => setCapacityModalVisible(false)}
                style={{ flex: 1 }}
              />
              <ActionButton
                title="Guardar"
                onPress={handleSaveCapacity}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 10,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  daysBar: {
    maxHeight: 54,
  },
  daysBarContent: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  dayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dayChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  dayChipTextActive: {
    color: '#FFFFFF',
  },
  dayCount: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  dayCountActive: {
    color: '#DBEAFE',
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  myResCard: {
    backgroundColor: COLORS.primaryLight,
    borderColor: '#BFDBFE',
    gap: 6,
    marginBottom: 4,
  },
  myResTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  myResRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  myResText: {
    fontSize: 12,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  slotCard: {
    gap: 10,
  },
  slotTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotTimeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotTime: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  capacityRow: {
    gap: 6,
  },
  capacityLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  resList: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 10,
    padding: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resInfo: {
    flex: 1,
  },
  resName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  resWs: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  cancelLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  slotActions: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  profNote: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 32, 56, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  bookingMeta: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  bookingSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  wsOption: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    marginBottom: 8,
  },
  wsOptionActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  wsOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  wsOptionTitleActive: {
    color: COLORS.primaryDark,
  },
  wsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wsPill: {
    width: '31%',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
  },
  wsPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  wsPillCode: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  wsPillBench: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  wsPillTextActive: {
    color: '#FFFFFF',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    marginBottom: 8,
  },
  centerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 32, 56, 0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  smallModal: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.surfaceAlt,
  },
});
