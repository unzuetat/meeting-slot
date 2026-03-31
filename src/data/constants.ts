import type { Department } from '../types'

export const departments: Department[] = ['PMO', 'Datos', 'Cliente', 'Arquitectura']

export const deptColors: Record<Department, string> = {
  PMO: '#2D5A3D',
  Datos: '#4A3D6B',
  Cliente: '#6B3D3D',
  Arquitectura: '#3D5A6B',
}

export const deptColorsBg: Record<Department, string> = {
  PMO: '#E8F0EB',
  Datos: '#ECEAF2',
  Cliente: '#F2EAEA',
  Arquitectura: '#EAF0F2',
}
