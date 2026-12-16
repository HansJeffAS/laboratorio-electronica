import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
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
import { SUBJECT_CATALOG } from '../data/seedData';
import { COLORS } from '../theme/colors';
import {
  ClassShift,
  DAYS_OF_WEEK,
  DayOfWeek,
  TIME_SLOTS,
} from '../types/lab';
import {
  findOverlappingShift,
  isValidTimeFormat,
  timeToMinutes,
} from '../utils/labHelpers';

export const ShiftsScreen: React.FC = () => {
  const { state, currentUser, saveShift, deleteShift } = useLab();
  const canManage = currentUser.role === 'admin' || currentUser.role === 'profesor';

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Lunes');
  const [viewMode, setViewMode] = useState<'dia' | 'semana'>('dia');

  // Estado del modal de creación/edición
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [subject, setSubject] = useState(SUBJECT_CATALOG[0]);
  const [professor, setProfessor] = useState('');
  const [group, setGroup] = useState('Grupo A');
  const [day, setDay] = useState<DayOfWeek>('Lunes');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [workstationIds, setWorkstationIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const dayShifts = useMemo(() => {
    return state.shifts
      .filter((s) => s.day === selectedDay)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [state.shifts, selectedDay]);

  const liveConflict = useMemo(() => {
    if (!isValidTimeFormat(startTime) || !isValidTimeFormat(endTime)) {
      return undefined;
    }
    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      return undefined;
    }
    return findOverlappingShift(state.shifts, day, startTime, endTime, editingId);
  }, [state.shifts, day, startTime, endTime, editingId]);

  const openCreateModal = () => {
    setEditingId(undefined);
    setSubject(SUBJECT_CATALOG[0]);
    setProfessor(
      currentUser.role === 'profesor' ? currentUser.name : 'Dra. Elena Ruiz'
    );
    setGroup('Grupo A');
    setDay(selectedDay);
    setStartTime('10:00');
    setEndTime('12:00');
    setWorkstationIds([]);
    setNotes('');
    setFormError(null);
    setModalVisible(true);
  };

  const openEditModal = (shift: ClassShift) => {
    setEditingId(shift.id);
    setSubject(shift.subject);
    setProfessor(shift.professor);
    setGroup(shift.group);
    setDay(shift.day);
    setStartTime(shift.startTime);
    setEndTime(shift.endTime);
    setWorkstationIds(shift.workstationIds);
    setNotes(shift.notes ?? '');
    setFormError(null);
    setModalVisible(true);
  };

  const toggleWorkstation = (wsId: string) => {
    setWorkstationIds((prev) =>
      prev.includes(wsId) ? prev.filter((id) => id !== wsId) : [...prev, wsId]
    );
  };

  const handleSave = () => {
    const result = saveShift({
      id: editingId,
      subject,
      professor,
      group,
      day,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      workstationIds,
      notes: notes.trim() || undefined,
    });
    if (!result.ok) {
      setFormError(result.message ?? 'Error al guardar el turno.');
      return;
    }
    setSelectedDay(day);
    setModalVisible(false);
  };

  const confirmDelete = (shift: ClassShift) => {
    if (Platform.OS === 'web') {
      deleteShift(shift.id);
      return;
    }
    Alert.alert(
      'Eliminar turno fijo',
      `¿Seguro que deseas eliminar "${shift.subject}" (${shift.day} ${shift.startTime}-${shift.endTime})?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteShift(shift.id),
        },
      ]
    );
  };

  const renderShiftCard = ({ item }: { item: ClassShift }) => {
    const assignedCodes = state.workstations
      .filter((w) => item.workstationIds.includes(w.id))
      .map((w) => w.code);

    return (
      <SectionCard style={styles.shiftCard}>
        <View style={styles.shiftHeader}>
          <View style={styles.timePill}>
            <Ionicons name="time-outline" size={14} color={COLORS.primary} />
            <Text style={styles.timePillText}>
              {item.startTime} - {item.endTime}
            </Text>
          </View>
          <StatusBadge
            label={item.group}
            color={COLORS.info}
            bgColor={COLORS.infoLight}
          />
        </View>

        <Text style={styles.shiftSubject}>{item.subject}</Text>
        <View style={styles.metaRow}>
          <Ionicons name="person-outline" size={14} color={COLORS.textSecondary} />
          <Text style={styles.metaText}>{item.professor}</Text>
        </View>

        {assignedCodes.length > 0 ? (
          <View style={styles.metaRow}>
            <Ionicons name="hardware-chip-outline" size={14} color={COLORS.textSecondary} />
            <Text style={styles.metaText}>
              Puestos: {assignedCodes.join(', ')}
            </Text>
          </View>
        ) : null}

        {item.notes ? <Text style={styles.notesText}>{item.notes}</Text> : null}

        {canManage ? (
          <View style={styles.cardActions}>
            <ActionButton
              title="Editar"
              variant="secondary"
              icon="create-outline"
              compact
              onPress={() => openEditModal(item)}
            />
            <ActionButton
              title="Eliminar"
              variant="danger"
              icon="trash-outline"
              compact
              onPress={() => confirmDelete(item)}
            />
          </View>
        ) : null}
      </SectionCard>
    );
  };

  return (
    <View style={styles.container}>
      {/* Barra superior: modo día/semana + botón nuevo turno */}
      <View style={styles.topControls}>
        <View style={styles.segmented}>
          <TouchableOpacity
            onPress={() => setViewMode('dia')}
            style={[
              styles.segmentBtn,
              viewMode === 'dia' && styles.segmentBtnActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                viewMode === 'dia' && styles.segmentTextActive,
              ]}
            >
              Por día
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setViewMode('semana')}
            style={[
              styles.segmentBtn,
              viewMode === 'semana' && styles.segmentBtnActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                viewMode === 'semana' && styles.segmentTextActive,
              ]}
            >
              Vista semanal
            </Text>
          </TouchableOpacity>
        </View>

        {canManage ? (
          <ActionButton
            title="Nuevo turno"
            icon="add"
            compact
            onPress={openCreateModal}
          />
        ) : null}
      </View>

      {viewMode === 'dia' ? (
        <>
          {/* Selector de días */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.daysBar}
            contentContainerStyle={styles.daysBarContent}
          >
            {DAYS_OF_WEEK.map((d) => {
              const count = state.shifts.filter((s) => s.day === d).length;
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
                    {count}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <FlatList
            data={dayShifts}
            keyExtractor={(item) => item.id}
            renderItem={renderShiftCard}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <EmptyState
                icon="calendar-outline"
                title={`Sin turnos el ${selectedDay}`}
                subtitle="El laboratorio está libre todo el día para acceso libre o nuevos turnos docentes."
              />
            }
          />
        </>
      ) : (
        /* Vista semanal completa con map y keys únicas */
        <ScrollView contentContainerStyle={styles.weeklyContent}>
          {DAYS_OF_WEEK.map((d) => {
            const shiftsForDay = state.shifts
              .filter((s) => s.day === d)
              .sort(
                (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
              );
            return (
              <SectionCard key={d} style={styles.weekDayCard}>
                <View style={styles.weekDayHeader}>
                  <Text style={styles.weekDayTitle}>{d}</Text>
                  <Text style={styles.weekDayCount}>
                    {shiftsForDay.length} turno(s)
                  </Text>
                </View>
                {shiftsForDay.length === 0 ? (
                  <Text style={styles.weekEmptyText}>
                    Sin docencia programada (todo el día disponible en acceso libre)
                  </Text>
                ) : (
                  <View style={styles.weekItems}>
                    {shiftsForDay.map((s) => (
                      <TouchableOpacity
                        key={s.id}
                        disabled={!canManage}
                        onPress={() => openEditModal(s)}
                        style={styles.weekItemRow}
                      >
                        <Text style={styles.weekItemTime}>
                          {s.startTime}-{s.endTime}
                        </Text>
                        <View style={styles.weekItemInfo}>
                          <Text style={styles.weekItemSubject}>{s.subject}</Text>
                          <Text style={styles.weekItemMeta}>
                            {s.professor} · {s.group}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </SectionCard>
            );
          })}
        </ScrollView>
      )}

      {/* Modal Crear / Editar Turno */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Editar turno fijo' : 'Nuevo turno fijo'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Asignatura</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipRow}
              >
                {SUBJECT_CATALOG.map((subj) => (
                  <TouchableOpacity
                    key={subj}
                    onPress={() => setSubject(subj)}
                    style={[
                      styles.selectChip,
                      subject === subj && styles.selectChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        subject === subj && styles.selectChipTextActive,
                      ]}
                    >
                      {subj}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TextInput
                style={styles.input}
                value={subject}
                onChangeText={setSubject}
                placeholder="Nombre de la asignatura"
              />

              <Text style={styles.fieldLabel}>Profesor</Text>
              <TextInput
                style={styles.input}
                value={professor}
                onChangeText={setProfessor}
                placeholder="Ej. Dra. Elena Ruiz"
              />

              <Text style={styles.fieldLabel}>Grupo</Text>
              <TextInput
                style={styles.input}
                value={group}
                onChangeText={setGroup}
                placeholder="Ej. Grupo A"
              />

              <Text style={styles.fieldLabel}>Día de la semana</Text>
              <View style={styles.daysPickRow}>
                {DAYS_OF_WEEK.map((d) => (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setDay(d)}
                    style={[
                      styles.selectChip,
                      day === d && styles.selectChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        day === d && styles.selectChipTextActive,
                      ]}
                    >
                      {d.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Franjas rápidas</Text>
              <View style={styles.slotsPickRow}>
                {TIME_SLOTS.map((slot) => {
                  const active =
                    startTime === slot.start && endTime === slot.end;
                  return (
                    <TouchableOpacity
                      key={slot.label}
                      onPress={() => {
                        setStartTime(slot.start);
                        setEndTime(slot.end);
                      }}
                      style={[
                        styles.selectChip,
                        active && styles.selectChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          active && styles.selectChipTextActive,
                        ]}
                      >
                        {slot.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.timeInputsRow}>
                <View style={styles.timeCol}>
                  <Text style={styles.fieldLabel}>Hora inicio (HH:MM)</Text>
                  <TextInput
                    style={styles.input}
                    value={startTime}
                    onChangeText={setStartTime}
                    placeholder="08:00"
                    maxLength={5}
                  />
                </View>
                <View style={styles.timeCol}>
                  <Text style={styles.fieldLabel}>Hora fin (HH:MM)</Text>
                  <TextInput
                    style={styles.input}
                    value={endTime}
                    onChangeText={setEndTime}
                    placeholder="10:00"
                    maxLength={5}
                  />
                </View>
              </View>

              {liveConflict ? (
                <View style={styles.conflictBanner}>
                  <Ionicons name="warning" size={18} color={COLORS.danger} />
                  <Text style={styles.conflictText}>
                    Solapamiento con "{liveConflict.subject}" ({liveConflict.startTime} -{' '}
                    {liveConflict.endTime})
                  </Text>
                </View>
              ) : null}

              <Text style={styles.fieldLabel}>
                Puestos asignados al turno (opcional)
              </Text>
              <View style={styles.wsPickRow}>
                {state.workstations.map((ws) => {
                  const broken = ws.status === 'averiado';
                  const picked = workstationIds.includes(ws.id);
                  return (
                    <TouchableOpacity
                      key={ws.id}
                      disabled={broken}
                      onPress={() => toggleWorkstation(ws.id)}
                      style={[
                        styles.wsChip,
                        picked && styles.wsChipActive,
                        broken && styles.wsChipBroken,
                      ]}
                    >
                      <Text
                        style={[
                          styles.wsChipText,
                          picked && styles.wsChipTextActive,
                          broken && styles.wsChipTextBroken,
                        ]}
                      >
                        {ws.code}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Notas de práctica</Text>
              <TextInput
                style={styles.input}
                value={notes}
                onChangeText={setNotes}
                placeholder="Descripción breve de la sesión"
              />

              {formError ? (
                <Text style={styles.errorText}>{formError}</Text>
              ) : null}

              <View style={styles.modalFooter}>
                <ActionButton
                  title="Cancelar"
                  variant="secondary"
                  onPress={() => setModalVisible(false)}
                  style={{ flex: 1 }}
                />
                <ActionButton
                  title="Guardar turno"
                  onPress={handleSave}
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    padding: 3,
    flex: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.surface,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: COLORS.primary,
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
    fontWeight: '800',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  dayCountActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  shiftCard: {
    gap: 8,
  },
  shiftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  timePillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  shiftSubject: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  notesText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  weeklyContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  weekDayCard: {
    gap: 8,
  },
  weekDayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  weekDayTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  weekDayCount: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  weekEmptyText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  weekItems: {
    gap: 6,
  },
  weekItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceAlt,
    padding: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  weekItemTime: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    width: 86,
  },
  weekItemInfo: {
    flex: 1,
  },
  weekItemSubject: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  weekItemMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 10,
    marginBottom: 4,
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
  chipRow: {
    marginBottom: 6,
  },
  daysPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  slotsPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    marginRight: 6,
  },
  selectChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  selectChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  selectChipTextActive: {
    color: '#FFFFFF',
  },
  timeInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  timeCol: {
    flex: 1,
  },
  conflictBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
  },
  conflictText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  wsPickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  wsChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
  },
  wsChipActive: {
    backgroundColor: COLORS.info,
    borderColor: COLORS.info,
  },
  wsChipBroken: {
    backgroundColor: COLORS.dangerLight,
    borderColor: '#FECACA',
  },
  wsChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  wsChipTextActive: {
    color: '#FFFFFF',
  },
  wsChipTextBroken: {
    color: COLORS.danger,
    textDecorationLine: 'line-through',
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
    marginBottom: 12,
  },
});
