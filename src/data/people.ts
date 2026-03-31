import { Person } from '../types'

export const people: Person[] = [
  // ── PMO (5) ──────────────────────────────────────────
  {
    id: 'pmo-01',
    name: 'Laura Martínez',
    role: 'Directora PMO',
    department: 'PMO',
    email: 'laura.martinez@oficinas.sl',
  },
  {
    id: 'pmo-02',
    name: 'Carlos Ruiz',
    role: 'Coordinador de Proyectos',
    department: 'PMO',
    email: 'carlos.ruiz@oficinas.sl',
  },
  {
    id: 'pmo-03',
    name: 'Marta Soler',
    role: 'Coordinadora de Proyectos',
    department: 'PMO',
    email: 'marta.soler@oficinas.sl',
  },
  {
    id: 'pmo-04',
    name: 'Javier Ortega',
    role: 'Analista de Planificación',
    department: 'PMO',
    email: 'javier.ortega@oficinas.sl',
  },
  {
    id: 'pmo-05',
    name: 'Ana Belén Torres',
    role: 'Gestora de Riesgos',
    department: 'PMO',
    email: 'anabelen.torres@oficinas.sl',
  },

  // ── Datos (5) ────────────────────────────────────────
  {
    id: 'dat-01',
    name: 'Pablo Navarro',
    role: 'Responsable de Datos',
    department: 'Datos',
    email: 'pablo.navarro@oficinas.sl',
  },
  {
    id: 'dat-02',
    name: 'Elena García',
    role: 'Ingeniera de Datos',
    department: 'Datos',
    email: 'elena.garcia@oficinas.sl',
  },
  {
    id: 'dat-03',
    name: 'Sergio Molina',
    role: 'Analista de Datos',
    department: 'Datos',
    email: 'sergio.molina@oficinas.sl',
  },
  {
    id: 'dat-04',
    name: 'Lucía Fernández',
    role: 'Científica de Datos',
    department: 'Datos',
    email: 'lucia.fernandez@oficinas.sl',
  },
  {
    id: 'dat-05',
    name: 'Raúl Herrero',
    role: 'Ingeniero BI',
    department: 'Datos',
    email: 'raul.herrero@oficinas.sl',
  },

  // ── Cliente (10) ─────────────────────────────────────
  {
    id: 'cli-01',
    name: 'Isabel Vidal',
    role: 'Directora de Servicio al Cliente',
    department: 'Cliente',
    email: 'isabel.vidal@oficinas.sl',
  },
  {
    id: 'cli-02',
    name: 'Fernando López',
    role: 'Gestor de Cuentas Senior',
    department: 'Cliente',
    email: 'fernando.lopez@oficinas.sl',
  },
  {
    id: 'cli-03',
    name: 'Patricia Moreno',
    role: 'Gestora de Cuentas',
    department: 'Cliente',
    email: 'patricia.moreno@oficinas.sl',
  },
  {
    id: 'cli-04',
    name: 'Diego Sánchez',
    role: 'Gestor de Cuentas',
    department: 'Cliente',
    email: 'diego.sanchez@oficinas.sl',
  },
  {
    id: 'cli-05',
    name: 'Carmen Roca',
    role: 'Especialista de Onboarding',
    department: 'Cliente',
    email: 'carmen.roca@oficinas.sl',
  },
  {
    id: 'cli-06',
    name: 'Andrés Pascual',
    role: 'Soporte Técnico',
    department: 'Cliente',
    email: 'andres.pascual@oficinas.sl',
  },
  {
    id: 'cli-07',
    name: 'Rosa Ibáñez',
    role: 'Soporte Técnico',
    department: 'Cliente',
    email: 'rosa.ibanez@oficinas.sl',
  },
  {
    id: 'cli-08',
    name: 'Miguel Ángel Peris',
    role: 'Analista de Satisfacción',
    department: 'Cliente',
    email: 'miguelangel.peris@oficinas.sl',
  },
  {
    id: 'cli-09',
    name: 'Nuria Blanch',
    role: 'Coordinadora de Proyectos Cliente',
    department: 'Cliente',
    email: 'nuria.blanch@oficinas.sl',
  },
  {
    id: 'cli-10',
    name: 'Tomás Gil',
    role: 'Gestor de Reclamaciones',
    department: 'Cliente',
    email: 'tomas.gil@oficinas.sl',
  },

  // ── Arquitectura (5) ────────────────────────────────
  {
    id: 'arq-01',
    name: 'Adrián Campos',
    role: 'Arquitecto Jefe',
    department: 'Arquitectura',
    email: 'adrian.campos@oficinas.sl',
  },
  {
    id: 'arq-02',
    name: 'Beatriz Llorens',
    role: 'Arquitecta de Soluciones',
    department: 'Arquitectura',
    email: 'beatriz.llorens@oficinas.sl',
  },
  {
    id: 'arq-03',
    name: 'Víctor Puig',
    role: 'Arquitecto de Infraestructura',
    department: 'Arquitectura',
    email: 'victor.puig@oficinas.sl',
  },
  {
    id: 'arq-04',
    name: 'Sandra Montes',
    role: 'Arquitecta de Integración',
    department: 'Arquitectura',
    email: 'sandra.montes@oficinas.sl',
  },
  {
    id: 'arq-05',
    name: 'Héctor Reig',
    role: 'Arquitecto de Seguridad',
    department: 'Arquitectura',
    email: 'hector.reig@oficinas.sl',
  },
]

/** Get initials for avatar */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter((_, i, arr) => i === 0 || i === arr.length - 1)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/** Get people by department */
export function getPeopleByDepartment(department: string): Person[] {
  return people.filter((p) => p.department === department)
}

/** Get person by ID */
export function getPersonById(id: string): Person | undefined {
  return people.find((p) => p.id === id)
}
