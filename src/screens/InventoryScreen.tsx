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
  INVENTORY_CATEGORIES,
  InventoryCategory,
  InventoryItem,
  LoanRecord,
} from '../types/lab';
import { getMaterialStatus, isLowStock } from '../utils/labHelpers';

type InventoryTab = 'materiales' | 'prestamos' | 'asignaturas';
type StatusFilter = 'Todos' | 'Stock bajo' | 'Defectuosos';

export const InventoryScreen: React.FC = () => {
  const {
    state,
    currentUser,
    saveInventoryItem,
    deleteInventoryItem,
    registerLoan,
    returnLoan,
    updateDefectiveUnits,
    saveSubjectRequirement,
    deleteSubjectRequirement,
  } = useLab();

  const isAdmin = currentUser.role === 'admin';
  const canManageOps = isAdmin || currentUser.role === 'profesor';

  const [activeTab, setActiveTab] = useState<InventoryTab>('materiales');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Todos');

  // Modal Alta/Edición de material
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | undefined>();
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] =
    useState<InventoryCategory>('Instrumentación');
  const [itemQty, setItemQty] = useState('10');
  const [itemAvail, setItemAvail] = useState('10');
  const [itemMin, setItemMin] = useState('3');
  const [itemLocation, setItemLocation] = useState('');
  const [itemError, setItemError] = useState<string | null>(null);

  // Modal Préstamo
  const [loanModalItem, setLoanModalItem] = useState<InventoryItem | null>(null);
  const [borrowerName, setBorrowerName] = useState('');
  const [loanQty, setLoanQty] = useState('1');
  const [loanSubject, setLoanSubject] = useState(SUBJECT_CATALOG[0]);
  const [loanError, setLoanError] = useState<string | null>(null);

  // Modal Defectuosos
  const [defModalItem, setDefModalItem] = useState<InventoryItem | null>(null);
  const [defCount, setDefCount] = useState('0');
  const [defNotes, setDefNotes] = useState('');
  const [defError, setDefError] = useState<string | null>(null);

  // Tab Asignaturas
  const [selectedSubject, setSelectedSubject] = useState(SUBJECT_CATALOG[0]);
  const [reqModalVisible, setReqModalVisible] = useState(false);
  const [reqItemId, setReqItemId] = useState(state.inventory[0]?.id ?? '');
  const [reqQty, setReqQty] = useState('4');
  const [reqError, setReqError] = useState<string | null>(null);

  const lowStockItems = useMemo(
    () => state.inventory.filter(isLowStock),
    [state.inventory]
  );

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.inventory.filter((item) => {
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === 'Todas' || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === 'Todos' ||
        (statusFilter === 'Stock bajo' && isLowStock(item)) ||
        (statusFilter === 'Defectuosos' && item.defectiveQuantity > 0);
      return matchesQuery && matchesCat && matchesStatus;
    });
  }, [state.inventory, search, categoryFilter, statusFilter]);

  const subjectReqs = useMemo(
    () =>
      state.subjectRequirements.filter((r) => r.subject === selectedSubject),
    [state.subjectRequirements, selectedSubject]
  );

  const openCreateItem = () => {
    setEditingItemId(undefined);
    setItemName('');
    setItemCategory('Instrumentación');
    setItemQty('10');
    setItemAvail('10');
    setItemMin('3');
    setItemLocation('Armario A1');
    setItemError(null);
    setItemModalVisible(true);
  };

  const openEditItem = (item: InventoryItem) => {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemQty(String(item.quantity));
    setItemAvail(String(item.availableQuantity));
    setItemMin(String(item.minStock));
    setItemLocation(item.location);
    setItemError(null);
    setItemModalVisible(true);
  };

  const handleSaveItem = () => {
    const existing = state.inventory.find((i) => i.id === editingItemId);
    const qty = parseInt(itemQty, 10) || 0;
    const avail = parseInt(itemAvail, 10) || 0;
    const min = parseInt(itemMin, 10) || 0;

    const res = saveInventoryItem({
      id: editingItemId,
      name: itemName,
      category: itemCategory,
      quantity: qty,
      availableQuantity: avail,
      defectiveQuantity: existing?.defectiveQuantity ?? 0,
      minStock: min,
      location: itemLocation,
      defectiveNotes: existing?.defectiveNotes,
    });
    if (!res.ok) {
      setItemError(res.message ?? 'Error al guardar material.');
      return;
    }
    setItemModalVisible(false);
  };

  const confirmDeleteItem = (item: InventoryItem) => {
    if (Platform.OS === 'web') {
      deleteInventoryItem(item.id);
      return;
    }
    Alert.alert('Dar de baja material', `¿Eliminar "${item.name}" del inventario?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => deleteInventoryItem(item.id),
      },
    ]);
  };

  const openLoanModal = (item: InventoryItem) => {
    setLoanModalItem(item);
    setBorrowerName(currentUser.name);
    setLoanQty('1');
    setLoanSubject(SUBJECT_CATALOG[0]);
    setLoanError(null);
  };

  const handleConfirmLoan = () => {
    if (!loanModalItem) return;
    const res = registerLoan({
      itemId: loanModalItem.id,
      borrowerName,
      borrowerRole: currentUser.role,
      quantity: parseInt(loanQty, 10) || 0,
      subject: loanSubject,
    });
    if (!res.ok) {
      setLoanError(res.message ?? 'Error al registrar préstamo.');
      return;
    }
    setLoanModalItem(null);
  };

  const openDefectiveModal = (item: InventoryItem) => {
    setDefModalItem(item);
    setDefCount(String(item.defectiveQuantity));
    setDefNotes(item.defectiveNotes ?? '');
    setDefError(null);
  };

  const handleSaveDefective = () => {
    if (!defModalItem) return;
    const res = updateDefectiveUnits(
      defModalItem.id,
      parseInt(defCount, 10) || 0,
      defNotes
    );
    if (!res.ok) {
      setDefError(res.message ?? 'No se pudo actualizar defectuosos.');
      return;
    }
    setDefModalItem(null);
  };

  const handleSaveRequirement = () => {
    const res = saveSubjectRequirement({
      subject: selectedSubject,
      itemId: reqItemId,
      requiredQuantity: parseInt(reqQty, 10) || 0,
    });
    if (!res.ok) {
      setReqError(res.message ?? 'Error al guardar necesidad.');
      return;
    }
    setReqModalVisible(false);
  };

  const renderItemCard = ({ item }: { item: InventoryItem }) => {
    const status = getMaterialStatus(item);
    const low = isLowStock(item);
    const badgeCfg = {
      Operativo: { color: COLORS.success, bg: COLORS.successLight },
      'Stock bajo': { color: COLORS.warning, bg: COLORS.warningLight },
      Agotado: { color: COLORS.danger, bg: COLORS.dangerLight },
      'Con defectuosos': { color: COLORS.purple, bg: COLORS.purpleLight },
    }[status];

    return (
      <SectionCard style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemCategory}>
              {item.category} · {item.location}
            </Text>
          </View>
          <StatusBadge
            label={status}
            color={badgeCfg.color}
            bgColor={badgeCfg.bg}
          />
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricNum}>{item.availableQuantity}</Text>
            <Text style={styles.metricLbl}>Disponibles</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricNum}>{item.quantity}</Text>
            <Text style={styles.metricLbl}>Total</Text>
          </View>
          <View style={styles.metricBox}>
            <Text
              style={[
                styles.metricNum,
                item.defectiveQuantity > 0 && { color: COLORS.danger },
              ]}
            >
              {item.defectiveQuantity}
            </Text>
            <Text style={styles.metricLbl}>Defectuosos</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricNum}>{item.minStock}</Text>
            <Text style={styles.metricLbl}>Mínimo</Text>
          </View>
        </View>

        {low ? (
          <View style={styles.lowWarning}>
            <Ionicons name="warning-outline" size={14} color={COLORS.warning} />
            <Text style={styles.lowWarningText}>
              Aviso de stock bajo (disponibles ≤ {item.minStock} uds.)
            </Text>
          </View>
        ) : null}

        {item.defectiveNotes ? (
          <Text style={styles.defNoteText}>
            Nota avería: {item.defectiveNotes}
          </Text>
        ) : null}

        {canManageOps ? (
          <View style={styles.actionsWrap}>
            <ActionButton
              title="Préstamo"
              icon="swap-horizontal"
              variant="secondary"
              compact
              disabled={item.availableQuantity <= 0}
              onPress={() => openLoanModal(item)}
            />
            <ActionButton
              title="Defectuosos"
              icon="build-outline"
              variant="warning"
              compact
              onPress={() => openDefectiveModal(item)}
            />
            {isAdmin ? (
              <>
                <ActionButton
                  title="Editar"
                  icon="create-outline"
                  variant="secondary"
                  compact
                  onPress={() => openEditItem(item)}
                />
                <ActionButton
                  title="Baja"
                  icon="trash-outline"
                  variant="danger"
                  compact
                  onPress={() => confirmDeleteItem(item)}
                />
              </>
            ) : null}
          </View>
        ) : null}
      </SectionCard>
    );
  };

  const renderLoanCard = ({ item }: { item: LoanRecord }) => (
    <SectionCard style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.itemName}>{item.itemName}</Text>
          <Text style={styles.itemCategory}>
            {item.borrowerName} · {item.quantity} ud(s).
            {item.subject ? ` · ${item.subject}` : ''}
          </Text>
        </View>
        <StatusBadge
          label={item.returned ? 'Devuelto' : 'En préstamo'}
          color={item.returned ? COLORS.success : COLORS.info}
          bgColor={item.returned ? COLORS.successLight : COLORS.infoLight}
        />
      </View>
      <Text style={styles.loanDateText}>
        Salida: {item.loanDate}
        {item.returnDate ? `  |  Devolución: ${item.returnDate}` : ''}
      </Text>
      {!item.returned && canManageOps ? (
        <ActionButton
          title="Registrar devolución"
          variant="success"
          icon="checkmark-done"
          compact
          onPress={() => returnLoan(item.id)}
        />
      ) : null}
    </SectionCard>
  );

  return (
    <View style={styles.container}>
      {/* Subnavegación */}
      <View style={styles.subNav}>
        {(
          [
            { key: 'materiales', label: 'Materiales' },
            { key: 'prestamos', label: 'Préstamos' },
            { key: 'asignaturas', label: 'Por Asignatura' },
          ] as { key: InventoryTab; label: string }[]
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={[
              styles.subNavBtn,
              activeTab === tab.key && styles.subNavBtnActive,
            ]}
          >
            <Text
              style={[
                styles.subNavText,
                activeTab === tab.key && styles.subNavTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'materiales' ? (
        <>
          {lowStockItems.length > 0 ? (
            <View style={styles.globalLowBanner}>
              <Ionicons name="alert-circle" size={16} color={COLORS.warning} />
              <Text style={styles.globalLowText}>
                {lowStockItems.length} material(es) con stock bajo:{' '}
                {lowStockItems.map((i) => i.name).join(', ')}
              </Text>
            </View>
          ) : null}

          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textMuted} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar material o ubicación..."
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            {isAdmin ? (
              <ActionButton
                title="Alta"
                icon="add"
                compact
                onPress={openCreateItem}
              />
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterBar}
            contentContainerStyle={styles.filterContent}
          >
            {(['Todas', ...INVENTORY_CATEGORIES] as string[]).map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategoryFilter(cat)}
                style={[
                  styles.filterChip,
                  categoryFilter === cat && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    categoryFilter === cat && styles.filterChipTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.statusFilterRow}>
            {(['Todos', 'Stock bajo', 'Defectuosos'] as StatusFilter[]).map(
              (sf) => (
                <TouchableOpacity
                  key={sf}
                  onPress={() => setStatusFilter(sf)}
                  style={[
                    styles.statusChip,
                    statusFilter === sf && styles.statusChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusChipText,
                      statusFilter === sf && styles.statusChipTextActive,
                    ]}
                  >
                    {sf}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>

          <FlatList
            data={filteredInventory}
            keyExtractor={(item) => item.id}
            renderItem={renderItemCard}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <EmptyState
                icon="cube-outline"
                title="Sin resultados"
                subtitle="Prueba a cambiar la búsqueda o los filtros de inventario."
              />
            }
          />
        </>
      ) : null}

      {activeTab === 'prestamos' ? (
        <FlatList
          data={state.loans}
          keyExtractor={(item) => item.id}
          renderItem={renderLoanCard}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              icon="swap-horizontal-outline"
              title="Sin préstamos registrados"
              subtitle="Registra préstamos desde la pestaña de Materiales."
            />
          }
        />
      ) : null}

      {activeTab === 'asignaturas' ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          <Text style={styles.fieldLabel}>Selecciona asignatura:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 8 }}
          >
            {SUBJECT_CATALOG.map((subj) => (
              <TouchableOpacity
                key={subj}
                onPress={() => setSelectedSubject(subj)}
                style={[
                  styles.filterChip,
                  selectedSubject === subj && styles.filterChipActive,
                  { marginRight: 8 },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedSubject === subj && styles.filterChipTextActive,
                  ]}
                >
                  {subj}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.subjHeader}>
            <Text style={styles.subjTitle}>
              Material requerido para {selectedSubject}
            </Text>
            {canManageOps ? (
              <ActionButton
                title="Añadir"
                icon="add"
                compact
                onPress={() => {
                  setReqItemId(state.inventory[0]?.id ?? '');
                  setReqQty('4');
                  setReqError(null);
                  setReqModalVisible(true);
                }}
              />
            ) : null}
          </View>

          {subjectReqs.length === 0 ? (
            <EmptyState
              icon="list-outline"
              title="Sin requisitos definidos"
              subtitle="Los profesores o el administrador pueden indicar qué materiales necesita esta asignatura."
            />
          ) : (
            subjectReqs.map((req) => {
              const invItem = state.inventory.find((i) => i.id === req.itemId);
              const available = invItem?.availableQuantity ?? 0;
              const enough = available >= req.requiredQuantity;
              return (
                <SectionCard key={req.id} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName}>
                        {invItem?.name ?? 'Material eliminado'}
                      </Text>
                      <Text style={styles.itemCategory}>
                        Necesario: {req.requiredQuantity} uds. · Disponible:{' '}
                        {available} uds.
                      </Text>
                    </View>
                    <StatusBadge
                      label={enough ? 'Stock OK' : 'Falta stock'}
                      color={enough ? COLORS.success : COLORS.danger}
                      bgColor={enough ? COLORS.successLight : COLORS.dangerLight}
                    />
                  </View>
                  {canManageOps ? (
                    <ActionButton
                      title="Quitar requisito"
                      variant="danger"
                      compact
                      onPress={() => deleteSubjectRequirement(req.id)}
                    />
                  ) : null}
                </SectionCard>
              );
            })
          )}
        </ScrollView>
      ) : null}

      {/* Modal Alta / Edición de Material */}
      <Modal
        visible={itemModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setItemModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingItemId ? 'Modificar material' : 'Alta de material'}
              </Text>
              <TouchableOpacity onPress={() => setItemModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <Text style={styles.fieldLabel}>Nombre del elemento</Text>
              <TextInput
                style={styles.input}
                value={itemName}
                onChangeText={setItemName}
                placeholder="Ej. Generador de funciones"
              />

              <Text style={styles.fieldLabel}>Categoría</Text>
              <View style={styles.chipsWrap}>
                {INVENTORY_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setItemCategory(cat)}
                    style={[
                      styles.filterChip,
                      itemCategory === cat && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        itemCategory === cat && styles.filterChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.rowInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Total</Text>
                  <TextInput
                    style={styles.input}
                    value={itemQty}
                    onChangeText={setItemQty}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Disponible</Text>
                  <TextInput
                    style={styles.input}
                    value={itemAvail}
                    onChangeText={setItemAvail}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Stock mín.</Text>
                  <TextInput
                    style={styles.input}
                    value={itemMin}
                    onChangeText={setItemMin}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Ubicación</Text>
              <TextInput
                style={styles.input}
                value={itemLocation}
                onChangeText={setItemLocation}
                placeholder="Ej. Armario B2"
              />

              {itemError ? (
                <Text style={styles.errorText}>{itemError}</Text>
              ) : null}

              <View style={styles.modalFooter}>
                <ActionButton
                  title="Cancelar"
                  variant="secondary"
                  onPress={() => setItemModalVisible(false)}
                  style={{ flex: 1 }}
                />
                <ActionButton
                  title="Guardar"
                  onPress={handleSaveItem}
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Préstamo */}
      <Modal
        visible={!!loanModalItem}
        animationType="fade"
        transparent
        onRequestClose={() => setLoanModalItem(null)}
      >
        <View style={styles.centerOverlay}>
          <View style={styles.smallModal}>
            <Text style={styles.modalTitle}>Registrar préstamo</Text>
            <Text style={styles.modalSub}>{loanModalItem?.name}</Text>

            <Text style={styles.fieldLabel}>Solicitante</Text>
            <TextInput
              style={styles.input}
              value={borrowerName}
              onChangeText={setBorrowerName}
            />

            <Text style={styles.fieldLabel}>
              Cantidad (máx. {loanModalItem?.availableQuantity})
            </Text>
            <TextInput
              style={styles.input}
              value={loanQty}
              onChangeText={setLoanQty}
              keyboardType="number-pad"
            />

            <Text style={styles.fieldLabel}>Asignatura</Text>
            <TextInput
              style={styles.input}
              value={loanSubject}
              onChangeText={setLoanSubject}
            />

            {loanError ? (
              <Text style={styles.errorText}>{loanError}</Text>
            ) : null}

            <View style={styles.modalFooter}>
              <ActionButton
                title="Cancelar"
                variant="secondary"
                onPress={() => setLoanModalItem(null)}
                style={{ flex: 1 }}
              />
              <ActionButton
                title="Prestar"
                onPress={handleConfirmLoan}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Defectuosos */}
      <Modal
        visible={!!defModalItem}
        animationType="fade"
        transparent
        onRequestClose={() => setDefModalItem(null)}
      >
        <View style={styles.centerOverlay}>
          <View style={styles.smallModal}>
            <Text style={styles.modalTitle}>Unidades defectuosas</Text>
            <Text style={styles.modalSub}>{defModalItem?.name}</Text>

            <Text style={styles.fieldLabel}>
              Cantidad defectuosa (0 - {defModalItem?.quantity})
            </Text>
            <TextInput
              style={styles.input}
              value={defCount}
              onChangeText={setDefCount}
              keyboardType="number-pad"
            />

            <Text style={styles.fieldLabel}>Observaciones de fallo</Text>
            <TextInput
              style={styles.input}
              value={defNotes}
              onChangeText={setDefNotes}
              placeholder="Ej. Conector dañado o calibración fallida"
            />

            {defError ? <Text style={styles.errorText}>{defError}</Text> : null}

            <View style={styles.modalFooter}>
              <ActionButton
                title="Cancelar"
                variant="secondary"
                onPress={() => setDefModalItem(null)}
                style={{ flex: 1 }}
              />
              <ActionButton
                title="Actualizar"
                onPress={handleSaveDefective}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Añadir Material Requerido por Asignatura */}
      <Modal
        visible={reqModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setReqModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Necesidad de stock · {selectedSubject}
              </Text>
              <TouchableOpacity onPress={() => setReqModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              <Text style={styles.fieldLabel}>Material</Text>
              <View style={styles.chipsWrap}>
                {state.inventory.map((inv) => (
                  <TouchableOpacity
                    key={inv.id}
                    onPress={() => setReqItemId(inv.id)}
                    style={[
                      styles.filterChip,
                      reqItemId === inv.id && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        reqItemId === inv.id && styles.filterChipTextActive,
                      ]}
                    >
                      {inv.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Cantidad necesaria</Text>
              <TextInput
                style={styles.input}
                value={reqQty}
                onChangeText={setReqQty}
                keyboardType="number-pad"
              />

              {reqError ? (
                <Text style={styles.errorText}>{reqError}</Text>
              ) : null}

              <View style={styles.modalFooter}>
                <ActionButton
                  title="Cancelar"
                  variant="secondary"
                  onPress={() => setReqModalVisible(false)}
                  style={{ flex: 1 }}
                />
                <ActionButton
                  title="Guardar requisito"
                  onPress={handleSaveRequirement}
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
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
  globalLowBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.warningLight,
    marginHorizontal: 12,
    marginBottom: 8,
    padding: 10,
    borderRadius: 10,
  },
  globalLowText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.warning,
  },
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 8,
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.text,
  },
  filterBar: {
    maxHeight: 44,
    marginTop: 8,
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
  statusFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  statusChipActive: {
    backgroundColor: COLORS.primaryDark,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  statusChipTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 12,
    gap: 10,
    paddingBottom: 28,
  },
  itemCard: {
    gap: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  itemCategory: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricBox: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metricNum: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  metricLbl: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  lowWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.warningLight,
    padding: 7,
    borderRadius: 8,
  },
  lowWarningText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.warning,
  },
  defNoteText: {
    fontSize: 12,
    color: COLORS.danger,
    fontStyle: 'italic',
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  loanDateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  subjHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  subjTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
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
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalSub: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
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
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 8,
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
