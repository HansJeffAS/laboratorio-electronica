# Lab Electrónica

App móvil para Android e iOS que gestiona un laboratorio de electrónica: turnos, acceso libre, inventario y puestos de trabajo.

Práctica de Evaluación Continua 3 · Diseño y despliegue de aplicaciones multiplataforma · UCJC

**Autores:** Santiago Vedia García y Hans Jefferson Arauco Sánchez

## Tecnologías

React Native 0.88, Expo 58, TypeScript, React Navigation, Context API y AsyncStorage.

## Instalación

```bash
git clone https://github.com/HansJeffAS/laboratorio-electronica.git
cd laboratorio-electronica
npm install
npx expo start
```

Escanea el código QR con Expo Go.

## Funcionalidades

- **Turnos:** crear, editar y eliminar, con vista por día y semanal. No permite solapamientos entre turnos.
- **Acceso libre:** franjas sin clase, reserva de plaza o puesto, cancelación y aforo máximo.
- **Inventario:** alta, baja y modificación, búsqueda por nombre y filtros. Préstamos, devoluciones, stock bajo, defectuosos y material por asignatura.
- **Puestos:** mapa y lista con su estado, asignación a turnos o reservas, incidencias y partes de reparación.

## Roles

El usuario se cambia desde **Inicio**.

- **Administrador:** acceso completo.
- **Profesor:** gestiona turnos, préstamos, defectuosos, material por asignatura y asignación de puestos. Notifica incidencias.
- **Alumno:** consulta, reserva en acceso libre y notifica incidencias.

## Uso

La app arranca sin datos, solo con 12 puestos y 5 usuarios de prueba. Empieza creando un turno y un material como administrador.

Los datos se guardan en cada móvil y no se comparten entre dispositivos.
