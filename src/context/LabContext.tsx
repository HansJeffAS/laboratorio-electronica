import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ClassShift,
  DayOfWeek,
  FreeAccessReservation,
  IncidentPriority,
  IncidentReport,
  IncidentStatus,
  InventoryItem,
  LabState,
  LoanRecord,
  SubjectMaterialRequirement,
  UserProfile,
  WorkstationStatus,
} from '../types/lab';
import { DEMO_USERS, INITIAL_LAB_STATE } from '../data/seedData';
import {
  findOverlappingShift,
  formatNow,
  generateId,
  isValidTimeFormat,
  timeToMinutes,
} from '../utils/labHelpers';

// v2: ignores the sample data stored by previous versions
const STORAGE_KEY = '@lab_electronica_state_v2';

interface ActionResult {
  ok: boolean;
  message?: string;
}

interface LabContextValue {
  state: LabState;
  isLoading: boolean;
  currentUser: UserProfile;
  users: UserProfile[];
  setCurrentUserId: (userId: string) => void;
  clearAllData: () => Promise<void>;

  // 1. Turnos de profesores y asignaturas
  saveShift: (
    shiftInput: Omit<ClassShift, 'id'> & { id?: string }
  ) => ActionResult;
  deleteShift: (shiftId: string) => void;

  // 2. Turnos de acceso libre
  updateMaxCapacity: (capacity: number) => ActionResult;
  createReservation: (params: {
    day: DayOfWeek;
    startTime: string;
    endTime: string;
    workstationId?: string;
  }) => ActionResult;
  cancelReservation: (reservationId: string) => void;

  // 3. Inventario
  saveInventoryItem: (
    itemInput: Omit<InventoryItem, 'id'> & { id?: string }
  ) => ActionResult;
  deleteInventoryItem: (itemId: string) => void;
  registerLoan: (params: {
    itemId: string;
    borrowerName: string;
    borrowerRole: UserProfile['role'];
    quantity: number;
    subject?: string;
  }) => ActionResult;
  returnLoan: (loanId: string) => void;
  updateDefectiveUnits: (
    itemId: string,
    defectiveQuantity: number,
    notes?: string
  ) => ActionResult;
  saveSubjectRequirement: (params: {
    subject: string;
    itemId: string;
    requiredQuantity: number;
  }) => ActionResult;
  deleteSubjectRequirement: (reqId: string) => void;

  // 4. Puestos de trabajo e incidencias
  updateWorkstationStatus: (
    workstationId: string,
    status: WorkstationStatus,
    assignedToLabel?: string
  ) => void;
  assignWorkstationToShift: (
    workstationId: string,
    shiftId?: string
  ) => ActionResult;
  assignWorkstationToReservation: (
    workstationId: string,
    reservationId?: string
  ) => ActionResult;
  reportIncident: (params: {
    workstationId: string;
    title: string;
    description: string;
    priority: IncidentPriority;
  }) => ActionResult;
  updateIncidentTicket: (params: {
    incidentId: string;
    status: IncidentStatus;
    technicianNotes?: string;
  }) => void;
}

const LabContext = createContext<LabContextValue | undefined>(undefined);

export const LabProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<LabState>(INITIAL_LAB_STATE);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hydrated, setHydrated] = useState<boolean>(false);

  // Cargar datos persistidos de AsyncStorage al iniciar
  useEffect(() => {
    let active = true;
    const loadState = async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<LabState>;
          setState({
            ...INITIAL_LAB_STATE,
            ...parsed,
          });
        }
      } catch (error) {
        console.warn('Error leyendo AsyncStorage:', error);
      } finally {
        if (active) {
          setIsLoading(false);
          setHydrated(true);
        }
      }
    };
    loadState();
    return () => {
      active = false;
    };
  }, []);

  // Guardar automáticamente cada cambio tras hidratar
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch((error) => {
      console.warn('Error guardando en AsyncStorage:', error);
    });
  }, [state, hydrated]);

  const currentUser = useMemo(() => {
    return (
      DEMO_USERS.find((u) => u.id === state.currentUserId) ?? DEMO_USERS[0]
    );
  }, [state.currentUserId]);

  const setCurrentUserId = useCallback((userId: string) => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  }, []);

  const clearAllData = useCallback(async () => {
    setState(INITIAL_LAB_STATE);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_LAB_STATE));
  }, []);

  // 1. Turnos de profesores y asignaturas
  const saveShift = useCallback(
    (shiftInput: Omit<ClassShift, 'id'> & { id?: string }): ActionResult => {
      if (!shiftInput.subject.trim() || !shiftInput.professor.trim() || !shiftInput.group.trim()) {
        return { ok: false, message: 'Completa asignatura, profesor y grupo.' };
      }
      if (
        !isValidTimeFormat(shiftInput.startTime) ||
        !isValidTimeFormat(shiftInput.endTime)
      ) {
        return { ok: false, message: 'Formato de hora inválido (usa HH:MM).' };
      }
      if (
        timeToMinutes(shiftInput.startTime) >= timeToMinutes(shiftInput.endTime)
      ) {
        return {
          ok: false,
          message: 'La hora de inicio debe ser anterior a la de fin.',
        };
      }

      const conflict = findOverlappingShift(
        state.shifts,
        shiftInput.day,
        shiftInput.startTime,
        shiftInput.endTime,
        shiftInput.id
      );

      if (conflict) {
        return {
          ok: false,
          message: `Solapamiento detectado con "${conflict.subject}" (${conflict.group}) de ${conflict.startTime} a ${conflict.endTime}.`,
        };
      }

      setState((prev) => {
        const shiftId = shiftInput.id ?? generateId('shift');
        const nextShift: ClassShift = {
          ...shiftInput,
          id: shiftId,
          subject: shiftInput.subject.trim(),
          professor: shiftInput.professor.trim(),
          group: shiftInput.group.trim(),
        };

        const exists = prev.shifts.some((s) => s.id === shiftId);
        const shifts = exists
          ? prev.shifts.map((s) => (s.id === shiftId ? nextShift : s))
          : [...prev.shifts, nextShift];

        // Sincronizar puestos asignados al turno (respetando puestos averiados)
        const workstations = prev.workstations.map((ws) => {
          if (ws.status === 'averiado') return ws;
          const shouldAssign = nextShift.workstationIds.includes(ws.id);
          if (shouldAssign) {
            return {
              ...ws,
              status: 'ocupado' as WorkstationStatus,
              assignedShiftId: shiftId,
              assignedReservationId: undefined,
              assignedToLabel: `${nextShift.subject} (${nextShift.group})`,
            };
          }
          if (ws.assignedShiftId === shiftId && !shouldAssign) {
            return {
              ...ws,
              status: 'libre' as WorkstationStatus,
              assignedShiftId: undefined,
              assignedToLabel: undefined,
            };
          }
          return ws;
        });

        return { ...prev, shifts, workstations };
      });

      return { ok: true };
    },
    [state.shifts]
  );

  const deleteShift = useCallback((shiftId: string) => {
    setState((prev) => ({
      ...prev,
      shifts: prev.shifts.filter((s) => s.id !== shiftId),
      workstations: prev.workstations.map((ws) =>
        ws.assignedShiftId === shiftId && ws.status !== 'averiado'
          ? {
              ...ws,
              status: 'libre',
              assignedShiftId: undefined,
              assignedToLabel: undefined,
            }
          : ws
      ),
    }));
  }, []);

  // 2. Turnos de acceso libre
  const updateMaxCapacity = useCallback((capacity: number): ActionResult => {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 50) {
      return {
        ok: false,
        message: 'El aforo máximo debe ser un entero entre 1 y 50 plazas.',
      };
    }
    setState((prev) => ({ ...prev, maxCapacity: capacity }));
    return { ok: true };
  }, []);

  const createReservation = useCallback(
    (params: {
      day: DayOfWeek;
      startTime: string;
      endTime: string;
      workstationId?: string;
    }): ActionResult => {
      const slotReservations = state.reservations.filter(
        (r) =>
          r.day === params.day &&
          r.startTime === params.startTime &&
          r.endTime === params.endTime
      );

      if (slotReservations.length >= state.maxCapacity) {
        return {
          ok: false,
          message: 'Aforo máximo alcanzado para esta franja de acceso libre.',
        };
      }

      const alreadyBooked = slotReservations.some(
        (r) => r.studentId === currentUser.id
      );
      if (alreadyBooked) {
        return {
          ok: false,
          message: 'Ya tienes una reserva activa en esta franja horaria.',
        };
      }

      const overlapClass = findOverlappingShift(
        state.shifts,
        params.day,
        params.startTime,
        params.endTime
      );
      if (overlapClass) {
        return {
          ok: false,
          message: `Franja ocupada por la clase de ${overlapClass.subject}.`,
        };
      }

      if (params.workstationId) {
        const ws = state.workstations.find((w) => w.id === params.workstationId);
        if (!ws || ws.status === 'averiado') {
          return {
            ok: false,
            message: 'El puesto seleccionado no está disponible o está averiado.',
          };
        }
        const wsTakenInSlot = slotReservations.some(
          (r) => r.workstationId === params.workstationId
        );
        if (wsTakenInSlot) {
          return {
            ok: false,
            message: 'Ese puesto ya está reservado en esta franja.',
          };
        }
      }

      const resId = generateId('res');
      const newRes: FreeAccessReservation = {
        id: resId,
        day: params.day,
        startTime: params.startTime,
        endTime: params.endTime,
        studentId: currentUser.id,
        studentName: currentUser.name,
        workstationId: params.workstationId,
        createdAt: formatNow(),
      };

      setState((prev) => ({
        ...prev,
        reservations: [...prev.reservations, newRes],
        workstations: params.workstationId
          ? prev.workstations.map((ws) =>
              ws.id === params.workstationId && ws.status === 'libre'
                ? {
                    ...ws,
                    status: 'reservado',
                    assignedReservationId: resId,
                    assignedToLabel: `Reserva: ${currentUser.name}`,
                  }
                : ws
            )
          : prev.workstations,
      }));

      return { ok: true };
    },
    [state.reservations, state.maxCapacity, state.shifts, state.workstations, currentUser]
  );

  const cancelReservation = useCallback((reservationId: string) => {
    setState((prev) => ({
      ...prev,
      reservations: prev.reservations.filter((r) => r.id !== reservationId),
      workstations: prev.workstations.map((ws) =>
        ws.assignedReservationId === reservationId && ws.status !== 'averiado'
          ? {
              ...ws,
              status: 'libre',
              assignedReservationId: undefined,
              assignedToLabel: undefined,
            }
          : ws
      ),
    }));
  }, []);

  // 3. Inventario
  const saveInventoryItem = useCallback(
    (itemInput: Omit<InventoryItem, 'id'> & { id?: string }): ActionResult => {
      if (!itemInput.name.trim() || !itemInput.location.trim()) {
        return { ok: false, message: 'Indica nombre y ubicación del material.' };
      }
      if (itemInput.quantity < 0 || itemInput.minStock < 0) {
        return { ok: false, message: 'Las cantidades no pueden ser negativas.' };
      }
      if (itemInput.defectiveQuantity > itemInput.quantity) {
        return {
          ok: false,
          message: 'Las unidades defectuosas no pueden superar el total.',
        };
      }
      if (itemInput.availableQuantity > itemInput.quantity - itemInput.defectiveQuantity) {
        return {
          ok: false,
          message: 'Disponible no puede superar (Total - Defectuosas).',
        };
      }

      setState((prev) => {
        const id = itemInput.id ?? generateId('inv');
        const nextItem: InventoryItem = {
          ...itemInput,
          id,
          name: itemInput.name.trim(),
          location: itemInput.location.trim(),
        };
        const exists = prev.inventory.some((i) => i.id === id);
        return {
          ...prev,
          inventory: exists
            ? prev.inventory.map((i) => (i.id === id ? nextItem : i))
            : [...prev.inventory, nextItem],
        };
      });
      return { ok: true };
    },
    []
  );

  const deleteInventoryItem = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((i) => i.id !== itemId),
      subjectRequirements: prev.subjectRequirements.filter(
        (r) => r.itemId !== itemId
      ),
    }));
  }, []);

  const registerLoan = useCallback(
    (params: {
      itemId: string;
      borrowerName: string;
      borrowerRole: UserProfile['role'];
      quantity: number;
      subject?: string;
    }): ActionResult => {
      const item = state.inventory.find((i) => i.id === params.itemId);
      if (!item) {
        return { ok: false, message: 'Material no encontrado.' };
      }
      if (!params.borrowerName.trim()) {
        return { ok: false, message: 'Indica quién solicita el préstamo.' };
      }
      if (params.quantity < 1 || params.quantity > item.availableQuantity) {
        return {
          ok: false,
          message: `Cantidad inválida. Disponible actual: ${item.availableQuantity}.`,
        };
      }

      const loan: LoanRecord = {
        id: generateId('loan'),
        itemId: item.id,
        itemName: item.name,
        borrowerName: params.borrowerName.trim(),
        borrowerRole: params.borrowerRole,
        quantity: params.quantity,
        subject: params.subject?.trim() || undefined,
        loanDate: formatNow(),
        returned: false,
      };

      setState((prev) => ({
        ...prev,
        loans: [loan, ...prev.loans],
        inventory: prev.inventory.map((i) =>
          i.id === item.id
            ? { ...i, availableQuantity: i.availableQuantity - params.quantity }
            : i
        ),
      }));

      return { ok: true };
    },
    [state.inventory]
  );

  const returnLoan = useCallback((loanId: string) => {
    setState((prev) => {
      const target = prev.loans.find((l) => l.id === loanId);
      if (!target || target.returned) return prev;
      return {
        ...prev,
        loans: prev.loans.map((l) =>
          l.id === loanId
            ? { ...l, returned: true, returnDate: formatNow() }
            : l
        ),
        inventory: prev.inventory.map((item) => {
          if (item.id !== target.itemId) return item;
          const maxPossible = Math.max(0, item.quantity - item.defectiveQuantity);
          return {
            ...item,
            availableQuantity: Math.min(
              maxPossible,
              item.availableQuantity + target.quantity
            ),
          };
        }),
      };
    });
  }, []);

  const updateDefectiveUnits = useCallback(
    (itemId: string, defectiveQuantity: number, notes?: string): ActionResult => {
      const item = state.inventory.find((i) => i.id === itemId);
      if (!item) return { ok: false, message: 'Material no encontrado.' };
      if (defectiveQuantity < 0 || defectiveQuantity > item.quantity) {
        return {
          ok: false,
          message: `Debe estar entre 0 y ${item.quantity}.`,
        };
      }

      const activeLoanQty = state.loans
        .filter((l) => l.itemId === itemId && !l.returned)
        .reduce((acc, l) => acc + l.quantity, 0);

      const maxDefective = Math.max(0, item.quantity - activeLoanQty);
      if (defectiveQuantity > maxDefective) {
        return {
          ok: false,
          message: `Hay ${activeLoanQty} unidades prestadas; máximo defectuosas permitidas: ${maxDefective}.`,
        };
      }

      const nextAvailable = Math.max(
        0,
        item.quantity - activeLoanQty - defectiveQuantity
      );

      setState((prev) => ({
        ...prev,
        inventory: prev.inventory.map((i) =>
          i.id === itemId
            ? {
                ...i,
                defectiveQuantity,
                availableQuantity: nextAvailable,
                defectiveNotes: notes?.trim() || undefined,
              }
            : i
        ),
      }));

      return { ok: true };
    },
    [state.inventory, state.loans]
  );

  const saveSubjectRequirement = useCallback(
    (params: {
      subject: string;
      itemId: string;
      requiredQuantity: number;
    }): ActionResult => {
      if (
        !params.subject.trim() ||
        !params.itemId ||
        params.requiredQuantity < 1
      ) {
        return {
          ok: false,
          message: 'Selecciona asignatura, material y cantidad mayor que 0.',
        };
      }

      setState((prev) => {
        const existing = prev.subjectRequirements.find(
          (r) => r.subject === params.subject && r.itemId === params.itemId
        );
        const nextReq: SubjectMaterialRequirement = {
          id: existing ? existing.id : generateId('req'),
          subject: params.subject,
          itemId: params.itemId,
          requiredQuantity: params.requiredQuantity,
        };
        return {
          ...prev,
          subjectRequirements: existing
            ? prev.subjectRequirements.map((r) =>
                r.id === existing.id ? nextReq : r
              )
            : [...prev.subjectRequirements, nextReq],
        };
      });

      return { ok: true };
    },
    []
  );

  const deleteSubjectRequirement = useCallback((reqId: string) => {
    setState((prev) => ({
      ...prev,
      subjectRequirements: prev.subjectRequirements.filter((r) => r.id !== reqId),
    }));
  }, []);

  // 4. Puestos de trabajo e incidencias
  const updateWorkstationStatus = useCallback(
    (
      workstationId: string,
      status: WorkstationStatus,
      assignedToLabel?: string
    ) => {
      setState((prev) => ({
        ...prev,
        workstations: prev.workstations.map((ws) => {
          if (ws.id !== workstationId) return ws;
          if (status === 'libre') {
            return {
              ...ws,
              status: 'libre',
              assignedShiftId: undefined,
              assignedReservationId: undefined,
              assignedToLabel: undefined,
            };
          }
          return {
            ...ws,
            status,
            assignedToLabel: assignedToLabel ?? ws.assignedToLabel,
          };
        }),
      }));
    },
    []
  );

  const assignWorkstationToShift = useCallback(
    (workstationId: string, shiftId?: string): ActionResult => {
      const ws = state.workstations.find((w) => w.id === workstationId);
      if (!ws) return { ok: false, message: 'Puesto no encontrado.' };
      if (ws.status === 'averiado') {
        return { ok: false, message: 'No se puede asignar un puesto averiado.' };
      }

      if (!shiftId) {
        updateWorkstationStatus(workstationId, 'libre');
        return { ok: true };
      }

      const shift = state.shifts.find((s) => s.id === shiftId);
      if (!shift) return { ok: false, message: 'Turno no encontrado.' };

      setState((prev) => ({
        ...prev,
        shifts: prev.shifts.map((s) =>
          s.id === shiftId && !s.workstationIds.includes(workstationId)
            ? { ...s, workstationIds: [...s.workstationIds, workstationId] }
            : s
        ),
        workstations: prev.workstations.map((w) =>
          w.id === workstationId
            ? {
                ...w,
                status: 'ocupado',
                assignedShiftId: shift.id,
                assignedReservationId: undefined,
                assignedToLabel: `${shift.subject} (${shift.group})`,
              }
            : w
        ),
      }));

      return { ok: true };
    },
    [state.workstations, state.shifts, updateWorkstationStatus]
  );

  const assignWorkstationToReservation = useCallback(
    (workstationId: string, reservationId?: string): ActionResult => {
      const ws = state.workstations.find((w) => w.id === workstationId);
      if (!ws) return { ok: false, message: 'Puesto no encontrado.' };
      if (ws.status === 'averiado') {
        return { ok: false, message: 'No se puede asignar un puesto averiado.' };
      }

      if (!reservationId) {
        updateWorkstationStatus(workstationId, 'libre');
        return { ok: true };
      }

      const res = state.reservations.find((r) => r.id === reservationId);
      if (!res) return { ok: false, message: 'Reserva no encontrada.' };

      setState((prev) => ({
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.id === reservationId ? { ...r, workstationId } : r
        ),
        workstations: prev.workstations.map((w) =>
          w.id === workstationId
            ? {
                ...w,
                status: 'reservado',
                assignedReservationId: res.id,
                assignedShiftId: undefined,
                assignedToLabel: `Reserva: ${res.studentName}`,
              }
            : w
        ),
      }));

      return { ok: true };
    },
    [state.workstations, state.reservations, updateWorkstationStatus]
  );

  const reportIncident = useCallback(
    (params: {
      workstationId: string;
      title: string;
      description: string;
      priority: IncidentPriority;
    }): ActionResult => {
      const ws = state.workstations.find((w) => w.id === params.workstationId);
      if (!ws) return { ok: false, message: 'Puesto no encontrado.' };
      if (!params.title.trim() || !params.description.trim()) {
        return {
          ok: false,
          message: 'Introduce un título y descripción de la incidencia.',
        };
      }

      const nextNumber = state.incidents.length + 1;
      const ticketCode = `INC-${String(nextNumber).padStart(3, '0')}`;
      const now = formatNow();

      const newIncident: IncidentReport = {
        id: generateId('inc'),
        ticketCode,
        workstationId: ws.id,
        workstationCode: ws.code,
        reportedBy: currentUser.name,
        reportedByRole: currentUser.role,
        title: params.title.trim(),
        description: params.description.trim(),
        priority: params.priority,
        status: currentUser.role === 'admin' ? 'Parte abierto' : 'Notificada',
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => ({
        ...prev,
        incidents: [newIncident, ...prev.incidents],
        workstations:
          newIncident.status === 'Parte abierto' || params.priority === 'Alta'
            ? prev.workstations.map((w) =>
                w.id === ws.id
                  ? {
                      ...w,
                      status: 'averiado',
                      assignedShiftId: undefined,
                      assignedReservationId: undefined,
                      assignedToLabel: newIncident.title,
                    }
                  : w
              )
            : prev.workstations,
      }));

      return { ok: true };
    },
    [state.workstations, state.incidents.length, currentUser]
  );

  const updateIncidentTicket = useCallback(
    (params: {
      incidentId: string;
      status: IncidentStatus;
      technicianNotes?: string;
    }) => {
      setState((prev) => {
        const target = prev.incidents.find((i) => i.id === params.incidentId);
        if (!target) return prev;

        const now = formatNow();
        const incidents = prev.incidents.map((inc) =>
          inc.id === params.incidentId
            ? {
                ...inc,
                status: params.status,
                technicianNotes:
                  params.technicianNotes !== undefined
                    ? params.technicianNotes.trim()
                    : inc.technicianNotes,
                updatedAt: now,
              }
            : inc
        );

        const workstations = prev.workstations.map((ws) => {
          if (ws.id !== target.workstationId) return ws;
          if (
            params.status === 'Parte abierto' ||
            params.status === 'En reparación'
          ) {
            return {
              ...ws,
              status: 'averiado' as WorkstationStatus,
              assignedShiftId: undefined,
              assignedReservationId: undefined,
              assignedToLabel: target.title,
            };
          }
          if (params.status === 'Resuelta' && ws.status === 'averiado') {
            return {
              ...ws,
              status: 'libre' as WorkstationStatus,
              assignedToLabel: undefined,
            };
          }
          return ws;
        });

        return { ...prev, incidents, workstations };
      });
    },
    []
  );

  const value = useMemo<LabContextValue>(
    () => ({
      state,
      isLoading,
      currentUser,
      users: DEMO_USERS,
      setCurrentUserId,
      clearAllData,
      saveShift,
      deleteShift,
      updateMaxCapacity,
      createReservation,
      cancelReservation,
      saveInventoryItem,
      deleteInventoryItem,
      registerLoan,
      returnLoan,
      updateDefectiveUnits,
      saveSubjectRequirement,
      deleteSubjectRequirement,
      updateWorkstationStatus,
      assignWorkstationToShift,
      assignWorkstationToReservation,
      reportIncident,
      updateIncidentTicket,
    }),
    [
      state,
      isLoading,
      currentUser,
      setCurrentUserId,
      clearAllData,
      saveShift,
      deleteShift,
      updateMaxCapacity,
      createReservation,
      cancelReservation,
      saveInventoryItem,
      deleteInventoryItem,
      registerLoan,
      returnLoan,
      updateDefectiveUnits,
      saveSubjectRequirement,
      deleteSubjectRequirement,
      updateWorkstationStatus,
      assignWorkstationToShift,
      assignWorkstationToReservation,
      reportIncident,
      updateIncidentTicket,
    ]
  );

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
};

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) {
    throw new Error('useLab debe usarse dentro de LabProvider');
  }
  return ctx;
}
