# App de Gestión para Laboratorio de Electrónica (React Native + Expo)

Aplicación móvil multiplataforma (Android e iOS) desarrollada con **React Native**, **Expo**, **TypeScript**, **React Navigation** y persistencia local con **AsyncStorage** para la Práctica de Evaluación Continua 3.

## Roles de usuario incluidos

Desde la pestaña **Inicio** se puede cambiar instantáneamente entre los tres perfiles del laboratorio:

- **Administrador (Técnico / Responsable)**: Control total sobre turnos, configuración de aforo máximo, altas/bajas/edición de inventario, préstamos, asignación de puestos y apertura/resolución de partes de reparación.
- **Profesor**: Creación/edición de turnos fijos docentes, registro de préstamos y material defectuoso, definición de stock requerido por asignatura, asignación de puestos y notificación de incidencias.
- **Alumno**: Consulta del horario semanal, reserva y cancelación de plazas/puestos en franjas de acceso libre, consulta de inventario y notificación de incidencias en puestos.

## Funcionalidades implementadas

1. **Turnos de profesores y asignaturas (`src/screens/ShiftsScreen.tsx`)**
   - Crear, editar y eliminar turnos fijos (`asignatura`, `profesor`, `grupo`, `día`, `franja horaria`, puestos asignados).
   - Vista por día y vista semanal completa.
   - Validación automática anti-solapamientos entre turnos.
2. **Turnos de acceso libre (`src/screens/FreeAccessScreen.tsx`)**
   - Cálculo dinámico de franjas libres sin clase docente.
   - Reserva de plaza general o puesto concreto y cancelación de reserva.
   - Control de aforo máximo configurable por el administrador.
3. **Inventario (`src/screens/InventoryScreen.tsx`)**
   - Listado con nombre, categoría, cantidad disponible/total, estado y ubicación.
   - Alta, baja y modificación con búsqueda por texto y filtros por categoría/estado.
   - Registro de préstamos y devoluciones, aviso automático de stock bajo y gestión de unidades defectuosas.
   - Requisitos de material por asignatura con comparativa frente al stock disponible.
4. **Puestos de trabajo (`src/screens/WorkstationsScreen.tsx`)**
   - Mapa visual del laboratorio por bancos y vista en lista con estado (`libre`, `ocupado`, `reservado`, `averiado`).
   - Asignación de puestos a turnos docentes o reservas de acceso libre.
   - Notificación de incidencias en puestos y apertura/seguimiento/resolución de partes de reparación.

## Cómo ejecutar el proyecto

```bash
npm install
npx expo start
```

- Escanea el código QR con **Expo Go** en Android o iOS, o pulsa `a` (emulador Android) / `i` (simulador iOS).
- Para comprobar tipos TypeScript:

```bash
npx tsc --noEmit
```
