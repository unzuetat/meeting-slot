# MeetingSlot

> Búsqueda inteligente de disponibilidad para equipos de 5-15 personas.

## Stack

- **Frontend:** React 18 + TypeScript
- **Estado:** Zustand
- **Build:** Vite
- **CSS:** Tailwind + CSS-in-JS editorial (Playfair Display + Source Sans 3, zero border-radius)
- **Tests:** Vitest
- **Deploy:** Vercel (root directory: `app`)
- **i18n:** ES/EN desde el día 1

## Setup

```bash
cd app
npm install
npm run dev
```

## Estructura

```
app/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── public/
│   └── favicon.svg
└── src/
    ├── main.tsx              # Entry point
    ├── index.css             # Tailwind directives
    ├── App.tsx               # ★ Aplicación completa (monolito para MVP)
    ├── types/index.ts        # Tipos TypeScript
    ├── data/
    │   ├── people.ts         # 25 personas, 4 departamentos
    │   ├── holidays.ts       # Festivos España + C. Valenciana 2026
    │   ├── calendars.ts      # Generador de eventos simulados
    │   └── index.ts          # Barrel export
    ├── engine/
    │   └── availability.ts   # Motor de disponibilidad (puro, sin side effects)
    ├── i18n/index.ts         # Traducciones ES/EN
    ├── utils/dates.ts        # Helpers de fecha
    └── stores/appStore.ts    # Zustand store
```

## Notas de arquitectura

### App.tsx es el monolito de MVP

El archivo `App.tsx` contiene la aplicación completa como un solo componente React
con CSS-in-JS embebido. Es autocontenido y funciona tal cual.

Los archivos en `types/`, `data/`, `engine/`, etc. son la **fundación modular**
para cuando se refactorice en componentes separados. El motor de `engine/availability.ts`
es la versión limpia y testeable del mismo algoritmo que está inline en App.tsx.

### Próximos pasos para Claude Code

1. **Refactorizar App.tsx** en componentes: `SearchView`, `CalendarView`, `PeopleView`,
   `SettingsView`, `ParticipantSelector`, `ResultCard`, etc.
2. **Extraer el CSS** del string literal a archivos `.css` o módulos Tailwind.
3. **Conectar el store Zustand** (ya definido en `stores/appStore.ts`) en lugar del
   estado local de App.tsx.
4. **Importar tipos, datos, motor** desde los módulos en lugar de tenerlos inline.
5. **Escribir tests** con Vitest para el motor de disponibilidad.

### Motor de disponibilidad

Puro, sin side effects. Recibe datos como argumentos, no lee del store.
Algoritmo en 4 pasos:
1. Genera candidatos (slots de 15 min)
2. Cruza calendarios por participante
3. Aplica time blocks recurrentes (almuerzo, comida, etc.)
4. Scoring: 60% disponibilidad general + 40% requeridos
5. Detecta "días sospechosos" (persona sin eventos = ¿día libre no registrado?)

### Time Blocks (bloqueos horarios)

Scope flexible: personas individuales, departamentos, o todos.
Días específicos (ej: solo jueves) o todos los días L-V.
Presets editables conversacionalmente via Claude.

### Conector real (futuro)

Swap limpio: `src/data/calendars.ts` → `src/connectors/graph-api.ts`.
Mismas interfaces. Microsoft Graph API `GET /users/{id}/calendarView`.

## Deploy en Vercel

- Root directory: `app`
- Build command: `npm run build`
- Output directory: `dist`
