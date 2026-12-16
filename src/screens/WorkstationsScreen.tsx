import React, { useMemo, useState } from 'react';
import {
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
import { COLORS } from '../theme/colors';
import {
  IncidentPriority,
  IncidentReport,
  IncidentStatus,
  Workstation,
  WorkstationStatus,
} from '../types/lab';

type TabMode = 'puestos' | 'partes';
type DisplayMode = 'mapa' | 'lista';

const STATUS_CFG: Record<
  WorkstationStatus,
  { label: string; color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  libre: {
    label: 'Libre',
    color: COLORS.success,
    bg: COLORS.successLight,
    icon: 'checkmark-circle',
  },
  ocupado: {
    label: 'Ocupado',
    color: COLORS.info,
    bg: COLORS.infoLight,
    icon: 'people',
  },
  reservado: {
    label: 'Reservado',
    color: COLORS.warning,
    bg: COLORS.warningLight,
    icon: 'bookmark',
  },
  averiado: {
    label: 'Averiado',
    color: COLORS.danger,
    bg: COLORS.dangerLight,
    icon: 'warning',
  },
};

export const WorkstationsScreen: React.FC = () => {
  const {
    state,
    currentUser,
    updateWorkstationStatus,
    assignWorkstationToShift,
    assignWorkstationToReservation,
    reportIncident,
    updateIncidentTicket,
  } = useLab();

  const isAdmin = currentUser.role === 'admin';
  const canAssign = isAdmin || currentUser.role === 'profesor';

  const [tabMode, setTabMode] = useState<TabMode>('puestos');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('mapa');
  const [statusFilter, setStatusFilter] = useState<'todos' | WorkstationStatus>(
    'todos'
  );
  const [incidentFilter, setIncidentFilter] = useState<'abiertas' | 'todas'>(
    'abiertas'
  );

  // Modal detalle de puesto
  const [selectedWsId, setSelectedWsId] = useState<string | null>(null);
  const selectedWs = useMemo(
    () => state.workstations.find((w) => w.id === selectedWsId) ?? null,
    [state.workstations, selectedWsId]
  );

  // Modal notificar incidencia
  const [incidentWs, setIncidentWs] = useState<Workstation | null>(null);
  const [incTitle, setIncTitle] = useState('');
  const [incDesc, setIncDesc] = useState('');
  const [incPriority, setIncPriority] = useState<IncidentPriority>('Media');
  const [incError, setIncError] = useState<string | null>(null);

  // Modal gestionar parte (Admin)
  const [editingTicket, setEditingTicket] = useState<IncidentReport | null>(
    null
  );
  const [ticketStatus, setTicketStatus] =
    useState<IncidentStatus>('Parte abierto');
  const [ticketNotes, setTicketNotes] = useState('');

  const benches = useMemo(() => {
    const groups: Record<string, Workstation[]> = {};
    state.workstations.forEach((ws) => {
      if (statusFilter !== 'todos' && ws.status !== statusFilter) return;
      if (!groups[ws.bench]) groups[ws.bench] = [];
      groups[ws.bench].push(ws);
    });
    return Object.entries(groups);
  }, [state.workstations, statusFilter]);

  const filteredList = useMemo(
    () =>
      state.workstations.filter(
        (ws) => statusFilter === 'todos' || ws.status === statusFilter
      ),
    [state.workstations, statusFilter]
  );

  const filteredIncidents = useMemo(
    () =>
      state.incidents.filter((inc) =>
        incidentFilter === 'abiertas' ? inc.status !== 'Resuelta' : true
      ),
    [state.incidents, incidentFilter]
  );

  const openReportModal = (ws: Workstation) => {
    setSelectedWsId(null);
    setIncidentWs(ws);
    setIncTitle('');
    setIncDesc('');
    setIncPriority('Media');
    setIncError(null);
  };

  const handleSubmitIncident = () => {
    if (!incidentWs) return;
    const res = reportIncident({
      workstationId: incidentWs.id,
      title: incTitle,
      description: incDesc,
      priority: incPriority,
    });
    if (!res.ok) {
      setIncError(res.message ?? 'Error al registrar incidencia.');
      return;
    }
    setIncidentWs(null);
  };

  const openTicketModal = (inc: IncidentReport) => {
    setEditingTicket(inc);
    setTicketStatus(
      inc.status === 'Notificada' ? 'Parte abierto' : inc.status
    );
    setTicketNotes(inc.technicianNotes ?? '');
  };

  const handleSaveTicket = () => {
    if (!editingTicket) return;
    updateIncidentTicket({
      incidentId: editingTicket.id,
      status: ticketStatus,
      technicianNotes: ticketNotes,
    });
    setEditingTicket(null);
  };

  const renderIncidentCard = ({ item }: { item: IncidentReport }) => {
    const statusColors: Record<IncidentStatus, { c: string; bg: string }> = {
      Notificada: { c: COLORS.warning, bg: COLORS.warningLight },
      'Parte abierto': { c: COLORS.danger, bg: COLORS.dangerLight },
      'En reparación': { c: COLORS.purple, bg: COLORS.purpleLight },
      Resuelta: { c: COLORS.success, bg: COLORS.successLight },
    };
    const sc = statusColors[item.status];

    return (
      <SectionCard style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.ticketCode}>
            {item.ticketCode} · Puesto {item.workstationCode}
          </Text>
          <StatusBadge label={item.status} color={sc.c} bgColor={sc.bg} />
        </View>

        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardDesc}>{item.description}</Text>

        <Text style={styles.metaText}>
          Prioridad: {item.priority} · Reportado por: {item.reportedBy} (
          {item.createdAt})
        </Text>

        {item.technicianNotes ? (
          <View style={styles.techBox}>
            <Text style={styles.techNotesLabel}>Parte técnico:</Text>
            <Text style={styles.techNotesText}>{item.technicianNotes}</Text>
          </View>
        ) : null}

        {isAdmin ? (
          <View style={styles.actionsRow}>
            {item.status === 'Notificada' ? (
              <ActionButton
                title="Abrir parte de reparación"
                icon="construct"
                variant="danger"
                compact
                onPress={() => openTicketModal(item)}
              />
            ) : (
              <ActionButton
                title="Gestionar parte"
                icon="create-outline"
                variant="secondary"
                compact
                onPress={() => openTicketModal(item)}
              />
            )}
          </View>
        ) : null}
      </SectionCard>
    );
  };

  return (
    <View style={styles.container}>
      {/* Subnavegación */}
      <View style={styles.subNav}>
        <TouchableOpacity
          onPress={() => setTabMode('puestos')}
          style={[
            styles.subNavBtn,
            tabMode === 'puestos' && styles.subNavBtnActive,
          ]}
        >
          <Text
            style={[
              styles.subNavText,
              tabMode === 'puestos' && styles.subNavTextActive,
            ]}
          >
            Mapa y Puestos ({state.workstations.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setTabMode('partes')}
          style={[
            styles.subNavBtn,
            tabMode === 'partes' && styles.subNavBtnActive,
          ]}
        >
          <Text
            style={[
              styles.subNavText,
              tabMode === 'partes' && styles.subNavTextActive,
            ]}
          >
            Incidencias y Partes (
            {state.incidents.filter((i) => i.status !== 'Resuelta').length})
          </Text>
        </TouchableOpacity>
      </View>

      {tabMode === 'puestos' ? (
        <>
          {/* Controles mapa/lista + filtros de estado */}
          <View style={styles.controlsRow}>
            <View style={styles.modeToggle}>
              <TouchableOpacity
                onPress={() => setDisplayMode('mapa')}
                style={[
                  styles.modeBtn,
                  displayMode === 'mapa' && styles.modeBtnActive,
                ]}
              >
                <Ionicons
                  name="grid-outline"
                  size={14}
                  color={displayMode === 'mapa' ? COLORS.primary : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.modeText,
                    displayMode === 'mapa' && styles.modeTextActive,
                  ]}
                >
                  Mapa
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setDisplayMode('lista')}
                style={[
                  styles.modeBtn,
                  displayMode === 'lista' && styles.modeBtnActive,
                ]}
              >
                <Ionicons
                  name="list-outline"
                  size={14}
                  color={displayMode === 'lista' ? COLORS.primary : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.modeText,
                    displayMode === 'lista' && styles.modeTextActive,
                  ]}
                >
                  Lista
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterBar}
            contentContainerStyle={styles.filterContent}
          >
            {(['todos', 'libre', 'ocupado', 'reservado', 'averiado'] as const).map(
              (st) => {
                const count =
                  st === 'todos'
                    ? state.workstations.length
                    : state.workstations.filter((w) => w.status === st).length;
                const active = statusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setStatusFilter(st)}
                    style={[
                      styles.filterChip,
                      active && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        active && styles.filterChipTextActive,
                      ]}
                    >
                      {st === 'todos' ? 'Todos' : STATUS_CFG[st].label} ({count})
                    </Text>
                  </TouchableOpacity>
                );
              }
            )}
          </ScrollView>

          {displayMode === 'mapa' ? (
            <ScrollView contentContainerStyle={styles.mapContent}>
              {benches.length === 0 ? (
                <EmptyState
                  icon="hardware-chip-outline"
                  title="Sin puestos con ese estado"
                  subtitle="Cambia el filtro superior para ver el resto del laboratorio."
                />
              ) : (
                benches.map(([benchName, items]) => (
                  <SectionCard key={benchName} style={styles.benchCard}>
                    <View style={styles.benchHeader}>
                      <Ionicons
                        name="desktop-outline"
                        size={16}
                        color={COLORS.primary}
                      />
                      <Text style={styles.benchTitle}>{benchName}</Text>
                    </View>
                    <View style={styles.benchGrid}>
                      {items.map((ws) => {
                        const cfg = STATUS_CFG[ws.status];
                        return (
                          <TouchableOpacity
                            key={ws.id}
                            onPress={() => setSelectedWsId(ws.id)}
                            style={[
                              styles.wsTile,
                              {
                                backgroundColor: cfg.bg,
                                borderColor: cfg.color,
                              },
                            ]}
                          >
                            <View style={styles.wsTileTop}>
                              <Text
                                style={[styles.wsCode, { color: cfg.color }]}
                              >
                                {ws.code}
                              </Text>
                              <Ionicons
                                name={cfg.icon}
                                size={14}
                                color={cfg.color}
                              />
                            </View>
                            <Text style={styles.wsEquip} numberOfLines={2}>
                              {ws.equipment}
                            </Text>
                            <Text
                              style={[styles.wsStatusText, { color: cfg.color }]}
                              numberOfLines={1}
                            >
                              {ws.assignedToLabel || cfg.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </SectionCard>
                ))
              )}
            </ScrollView>
          ) : (
            <FlatList
              data={filteredList}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const cfg = STATUS_CFG[item.status];
                return (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setSelectedWsId(item.id)}
                  >
                    <SectionCard style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>
                          Puesto {item.code} · {item.bench}
                        </Text>
                        <StatusBadge
                          label={cfg.label}
                          color={cfg.color}
                          bgColor={cfg.bg}
                          icon={cfg.icon}
                        />
                      </View>
                      <Text style={styles.cardDesc}>{item.equipment}</Text>
                      {item.assignedToLabel ? (
                        <Text style={styles.metaText}>
                          Asignado a: {item.assignedToLabel}
                        </Text>
                      ) : null}
                    </SectionCard>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </>
      ) : (
        <>
          <View style={styles.incFilterRow}>
            {(['abiertas', 'todas'] as const).map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setIncidentFilter(f)}
                style={[
                  styles.filterChip,
                  incidentFilter === f && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    incidentFilter === f && styles.filterChipTextActive,
                  ]}
                >
                  {f === 'abiertas' ? 'Pendientes / En reparación' : 'Historial completo'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <FlatList
            data={filteredIncidents}
            keyExtractor={(item) => item.id}
            renderItem={renderIncidentCard}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <EmptyState
                icon="checkmark-done-circle-outline"
                title="Sin incidencias pendientes"
                subtitle="Todos los equipos del laboratorio están operativos."
              />
            }
          />
        </>
      )}

      {/* Modal Detalle y Asignación de Puesto */}
      <Modal
        visible={!!selectedWs}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedWsId(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Puesto {selectedWs?.code} · {selectedWs?.bench}
              </Text>
              <TouchableOpacity onPress={() => setSelectedWsId(null)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {selectedWs ? (
              <ScrollView>
                <StatusBadge
                  label={STATUS_CFG[selectedWs.status].label}
                  color={STATUS_CFG[selectedWs.status].color}
                  bgColor={STATUS_CFG[selectedWs.status].bg}
                  icon={STATUS_CFG[selectedWs.status].icon}
                />
                <Text style={styles.wsDetailEquip}>{selectedWs.equipment}</Text>
                {selectedWs.assignedToLabel ? (
                  <Text style={styles.wsDetailAssigned}>
                    Asignación actual: {selectedWs.assignedToLabel}
                  </Text>
                ) : null}

                {canAssign ? (
                  <>
                    <Text style={styles.fieldLabel}>Cambiar estado manual:</Text>
                    <View style={styles.chipsWrap}>
                      {(['libre', 'ocupado', 'reservado', 'averiado'] as WorkstationStatus[]).map(
                        (st) => (
                          <TouchableOpacity
                            key={st}
                            onPress={() => updateWorkstationStatus(selectedWs.id, st)}
                            style={[
                              styles.filterChip,
                              selectedWs.status === st && styles.filterChipActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.filterChipText,
                                selectedWs.status === st &&
                                  styles.filterChipTextActive,
                              ]}
                            >
                              {STATUS_CFG[st].label}
                            </Text>
                          </TouchableOpacity>
                        )
                      )}
                    </View>

                    <Text style={styles.fieldLabel}>
                      Asignar a un turno docente:
                    </Text>
                    <View style={styles.assignList}>
                      {state.shifts.map((shift) => (
                        <TouchableOpacity
                          key={shift.id}
                          onPress={() =>
                            assignWorkstationToShift(selectedWs.id, shift.id)
                          }
                          style={[
                            styles.assignItem,
                            selectedWs.assignedShiftId === shift.id &&
                              styles.assignItemActive,
                          ]}
                        >
                          <Text style={styles.assignItemText}>
                            {shift.day} {shift.startTime} · {shift.subject} (
                            {shift.group})
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    {state.reservations.length > 0 ? (
                      <>
                        <Text style={styles.fieldLabel}>
                          Asignar a una reserva de acceso libre:
                        </Text>
                        <View style={styles.assignList}>
                          {state.reservations.map((res) => (
                            <TouchableOpacity
                              key={res.id}
                              onPress={() =>
                                assignWorkstationToReservation(
                                  selectedWs.id,
                                  res.id
                                )
                              }
                              style={[
                                styles.assignItem,
                                selectedWs.assignedReservationId === res.id &&
                                  styles.assignItemActive,
                              ]}
                            >
                              <Text style={styles.assignItemText}>
                                {res.day} {res.startTime}-{res.endTime} ·{' '}
                                {res.studentName}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </>
                    ) : null}
                  </>
                ) : null}

                <View style={styles.modalFooter}>
                  <ActionButton
                    title="Notificar incidencia en este puesto"
                    variant="danger"
                    icon="warning-outline"
                    onPress={() => openReportModal(selectedWs)}
                    style={{ flex: 1 }}
                  />
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Modal Notificar Incidencia */}
      <Modal
        visible={!!incidentWs}
        animationType="slide"
        transparent
        onRequestClose={() => setIncidentWs(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Notificar incidencia · {incidentWs?.code}
              </Text>
              <TouchableOpacity onPress={() => setIncidentWs(null)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <Text style={styles.fieldLabel}>Título breve</Text>
              <TextInput
                style={styles.input}
                value={incTitle}
                onChangeText={setIncTitle}
                placeholder="Ej. Fuente DC no entrega voltaje"
              />

              <Text style={styles.fieldLabel}>Descripción del problema</Text>
              <TextInput
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                value={incDesc}
                onChangeText={setIncDesc}
                multiline
                placeholder="Describe el equipo afectado y los síntomas observados..."
              />

              <Text style={styles.fieldLabel}>Prioridad</Text>
              <View style={styles.chipsWrap}>
                {(['Baja', 'Media', 'Alta'] as IncidentPriority[]).map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setIncPriority(p)}
                    style={[
                      styles.filterChip,
                      incPriority === p && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        incPriority === p && styles.filterChipTextActive,
                      ]}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {incError ? <Text style={styles.errorText}>{incError}</Text> : null}

              <View style={styles.modalFooter}>
                <ActionButton
                  title="Cancelar"
                  variant="secondary"
                  onPress={() => setIncidentWs(null)}
                  style={{ flex: 1 }}
                />
                <ActionButton
                  title="Enviar notificación"
                  variant="danger"
                  onPress={handleSubmitIncident}
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Abrir / Gestionar Parte de Incidente (Admin) */}
      <Modal
        visible={!!editingTicket}
        animationType="fade"
        transparent
        onRequestClose={() => setEditingTicket(null)}
      >
        <View style={styles.centerOverlay}>
          <View style={styles.smallModal}>
            <Text style={styles.modalTitle}>
              Parte {editingTicket?.ticketCode} · {editingTicket?.workstationCode}
            </Text>
            <Text style={styles.wsDetailAssigned}>{editingTicket?.title}</Text>

            <Text style={styles.fieldLabel}>Estado del parte</Text>
            <View style={styles.chipsWrap}>
              {(
                ['Parte abierto', 'En reparación', 'Resuelta'] as IncidentStatus[]
              ).map((st) => (
                <TouchableOpacity
                  key={st}
                  onPress={() => setTicketStatus(st)}
                  style={[
                    styles.filterChip,
                    ticketStatus === st && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      ticketStatus === st && styles.filterChipTextActive,
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Notas técnicas / diagnóstico</Text>
            <TextInput
              style={[styles.input, { height: 76, textAlignVertical: 'top' }]}
              value={ticketNotes}
              onChangeText={setTicketNotes}
              multiline
              placeholder="Pieza sustituida, calibración realizada..."
            />

            <View style={styles.modalFooter}>
              <ActionButton
                title="Cancelar"
                variant="secondary"
                onPress={() => setEditingTicket(null)}
                style={{ flex: 1 }}
              />
              <ActionButton
                title="Guardar parte"
                onPress={handleSaveTicket}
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
  subNav: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    margin: 12,
    marginBottom: 8,
    borderRadius: 10,
    padding: 3,
  },
  subNavBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
  },
  subNavBtnActive: {
    backgroundColor: COLORS.surface,
  },
  subNavText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  subNavTextActive: {
    color: COLORS.primary,
  },
  controlsRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modeToggle: {
    flexDirection: 'row',
    gap: 6,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeBtnActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modeTextActive: {
    color: COLORS.primary,
  },
  filterBar: {
    maxHeight: 46,
    marginTop: 6,
  },
  filterContent: {
    paddingHorizontal: 12,
    gap: 6,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  mapContent: {
    padding: 12,
    gap: 12,
    paddingBottom: 28,
  },
  benchCard: {
    gap: 10,
  },
  benchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  benchTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  benchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wsTile: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 10,
    gap: 4,
  },
  wsTileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wsCode: {
    fontSize: 15,
    fontWeight: '900',
  },
  wsEquip: {
    fontSize: 11,
    color: COLORS.text,
    fontWeight: '600',
    lineHeight: 15,
  },
  wsStatusText: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  listContent: {
    padding: 12,
    gap: 10,
    paddingBottom: 28,
  },
  card: {
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  incFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 4,
  },
  ticketCode: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  techBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  techNotesLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  techNotesText: {
    fontSize: 12,
    color: COLORS.text,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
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
    maxHeight: '88%',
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
  wsDetailEquip: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
    marginTop: 10,
  },
  wsDetailAssigned: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  assignList: {
    gap: 6,
  },
  assignItem: {
    padding: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
  },
  assignItemActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  assignItemText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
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
    padding: 20,
  },
  smallModal: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
  },
});
