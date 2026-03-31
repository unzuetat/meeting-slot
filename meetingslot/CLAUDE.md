# CLAUDE.md — Instrucciones para Claude Code

## Contexto del proyecto

MeetingSlot es una herramienta de búsqueda de disponibilidad para equipos de 5-15 personas.
Proyecto de Unzuetat para su portfolio. Datos simulados (Oficinas SL, 25 personas, 4 departamentos).

## Estado actual

`App.tsx` es un monolito funcional con todo inline: tipos, datos, motor, i18n, CSS, componentes.
Los archivos modulares en `types/`, `data/`, `engine/`, etc. son la fundación para refactorizar.

## Estética — NO CAMBIAR

- Tipografía: Playfair Display (display) + Source Sans 3 (body)
- Border-radius: SIEMPRE 0 (zero border-radius editorial)
- Paleta: tinta (#1A1A1A) sobre crema (#FAFAF8)
- Colores por departamento: PMO=#2D5A3D, Datos=#4A3D6B, Cliente=#6B3D3D, Arquitectura=#3D5A6B
- i18n: SIEMPRE ES + EN

## Decisiones técnicas — RESPETAR

1. Motor puro sin side effects — todo como argumentos, nada del store
2. Interfaces agnósticas a la fuente de datos
3. Participantes requeridos vs opcionales — distinción clave
4. Score visible siempre (0-100)
5. Festivos como datos, no como lógica
6. Time blocks con scope flexible (personas + departamentos)
7. Detección de días sospechosos (persona sin eventos = posible día libre)

## Comandos

```bash
cd app
npm install
npm run dev     # Desarrollo
npm run build   # Producción
npm test        # Tests
```

## Tareas pendientes

- [ ] Refactorizar App.tsx en componentes separados
- [ ] Extraer CSS a archivos/módulos
- [ ] Conectar Zustand store
- [ ] Tests del motor de disponibilidad
- [ ] Vista de calendario: mejorar superposición de eventos de múltiples personas
- [ ] Responsive: pulir vista de calendario en móvil
- [ ] Preparar conector Microsoft Graph API (src/connectors/graph-api.ts)
