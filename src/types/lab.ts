export type UserRole = 'admin' | 'profesor' | 'alumno';

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  detail: string;
}

export type DayOfWeek = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
];

export const TIME_SLOTS: { start: string; end: string; label: string }[] = [
  { start: '08:00', end: '10:00', label: '08:00 - 10:00' },
  { start: '10:00', end: '12:00', label: '10:00 - 12:00' },
  { start: '12:00', end: '14:00', label: '12:00 - 14:00' },
  { start: '15:00', end: '17:00', label: '15:00 - 17:00' },
  { start: '17:00', end: '19:00', label: '17:00 - 19:00' },
  { start: '19:00', end: '21:00', label: '19:00 - 21:00' },
];

export interface ClassShift {
  id: string;
  subject: string;
  professor: string;
  group: string;
  day: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  workstationIds: string[];
  notes?: string;
}

export interface FreeAccessReservation {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  studentId: string;
  studentName: string;
  workstationId?: string;
  createdAt: string;
}

export type InventoryCategory =
  | 'Instrumentación'
  | 'Componentes'
  | 'Microcontroladores'
  | 'Herramientas'
  | 'Fuentes y Cables';

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  'Instrumentación',
  'Componentes',
  'Microcontroladores',
  'Herramientas',
  'Fuentes y Cables',
];

export type MaterialStatus = 'Operativo' | 'Stock bajo' | 'Agotado' | 'Con defectuosos';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  quantity: number;
  availableQuantity: number;
  defectiveQuantity: number;
  minStock: number;
  location: string;
  defectiveNotes?: string;
}

export interface LoanRecord {
  id: string;
  itemId: string;
  itemName: string;
  borrowerName: string;
  borrowerRole: UserRole;
  quantity: number;
  subject?: string;
  loanDate: string;
  returnDate?: string;
  returned: boolean;
}

export interface SubjectMaterialRequirement {
  id: string;
  subject: string;
  itemId: string;
  requiredQuantity: number;
}

export type WorkstationStatus = 'libre' | 'ocupado' | 'reservado' | 'averiado';

export interface Workstation {
  id: string;
  code: string;     // e.g. "P01"
  bench: string;    // e.g. "Banco A"
  equipment: string;
  status: WorkstationStatus;
  assignedShiftId?: string;
  assignedReservationId?: string;
  assignedToLabel?: string;
}

export type IncidentStatus = 'Notificada' | 'Parte abierto' | 'En reparación' | 'Resuelta';
export type IncidentPriority = 'Baja' | 'Media' | 'Alta';

export interface IncidentReport {
  id: string;
  ticketCode: string; // e.g. "INC-001"
  workstationId: string;
  workstationCode: string;
  reportedBy: string;
  reportedByRole: UserRole;
  title: string;
  description: string;
  priority: IncidentPriority;
  status: IncidentStatus;
  technicianNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabState {
  currentUserId: string;
  maxCapacity: number;
  shifts: ClassShift[];
  reservations: FreeAccessReservation[];
  inventory: InventoryItem[];
  loans: LoanRecord[];
  subjectRequirements: SubjectMaterialRequirement[];
  workstations: Workstation[];
  incidents: IncidentReport[];
}
