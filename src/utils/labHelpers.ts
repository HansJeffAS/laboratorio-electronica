import {
  ClassShift,
  DayOfWeek,
  FreeAccessReservation,
  InventoryItem,
  MaterialStatus,
  SubjectMaterialRequirement,
  TIME_SLOTS,
} from '../types/lab';

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export function formatNow(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function isValidTimeFormat(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim());
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a0 = timeToMinutes(startA);
  const a1 = timeToMinutes(endA);
  const b0 = timeToMinutes(startB);
  const b1 = timeToMinutes(endB);
  return a0 < b1 && b0 < a1;
}

export function findOverlappingShift(
  shifts: ClassShift[],
  day: DayOfWeek,
  startTime: string,
  endTime: string,
  excludeShiftId?: string
): ClassShift | undefined {
  return shifts.find(
    (s) =>
      s.id !== excludeShiftId &&
      s.day === day &&
      rangesOverlap(s.startTime, s.endTime, startTime, endTime)
  );
}

// Subjects are not predefined: they come from the shifts and requirements created by users
export function getSubjects(
  shifts: ClassShift[],
  requirements: SubjectMaterialRequirement[]
): string[] {
  const names = [...shifts, ...requirements].map((entry) => entry.subject);
  return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b, 'es'));
}

export interface FreeAccessSlot {
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  label: string;
  reservations: FreeAccessReservation[];
  occupiedCount: number;
  maxCapacity: number;
  isFull: boolean;
}

export function getFreeSlotsForDay(
  day: DayOfWeek,
  shifts: ClassShift[],
  reservations: FreeAccessReservation[],
  maxCapacity: number
): FreeAccessSlot[] {
  return TIME_SLOTS.filter((slot) => {
    // Una franja está disponible para acceso libre si NO se solapa con ningún turno docente fijo
    const conflict = findOverlappingShift(shifts, day, slot.start, slot.end);
    return !conflict;
  }).map((slot) => {
    const slotReservations = reservations.filter(
      (r) => r.day === day && r.startTime === slot.start && r.endTime === slot.end
    );
    const occupiedCount = slotReservations.length;
    return {
      day,
      startTime: slot.start,
      endTime: slot.end,
      label: slot.label,
      reservations: slotReservations,
      occupiedCount,
      maxCapacity,
      isFull: occupiedCount >= maxCapacity,
    };
  });
}

export function isLowStock(item: InventoryItem): boolean {
  return item.availableQuantity <= item.minStock;
}

export function getMaterialStatus(item: InventoryItem): MaterialStatus {
  if (item.availableQuantity <= 0) {
    return 'Agotado';
  }
  if (item.defectiveQuantity > 0 && item.availableQuantity <= item.minStock) {
    return 'Stock bajo';
  }
  if (item.defectiveQuantity > 0) {
    return 'Con defectuosos';
  }
  if (item.availableQuantity <= item.minStock) {
    return 'Stock bajo';
  }
  return 'Operativo';
}

export function getRoleLabel(role: 'admin' | 'profesor' | 'alumno'): string {
  switch (role) {
    case 'admin':
      return 'Administrador / Técnico';
    case 'profesor':
      return 'Profesor';
    case 'alumno':
      return 'Alumno';
  }
}
