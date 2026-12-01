import { COLOMBIA_MUNICIPALITY_CODE_LIST } from '../../../backend/src/config/divipola.data';

export interface DepartmentOption {
  code: string;
  name: string;
}

export interface MunicipalityOption {
  code: string;
  departmentCode: string;
  name: string;
}

/**
 * 33 official Colombian DIVIPOLA department codes aligned with backend validation.
 */
export const COLOMBIA_DEPARTMENTS: readonly DepartmentOption[] = [
  { code: '91', name: 'Amazonas' },
  { code: '05', name: 'Antioquia' },
  { code: '81', name: 'Arauca' },
  { code: '88', name: 'Archipiélago de San Andrés y Providencia' },
  { code: '08', name: 'Atlántico' },
  { code: '11', name: 'Bogotá, D.C.' },
  { code: '13', name: 'Bolívar' },
  { code: '15', name: 'Boyacá' },
  { code: '17', name: 'Caldas' },
  { code: '18', name: 'Caquetá' },
  { code: '85', name: 'Casanare' },
  { code: '19', name: 'Cauca' },
  { code: '20', name: 'Cesar' },
  { code: '27', name: 'Chocó' },
  { code: '23', name: 'Córdoba' },
  { code: '25', name: 'Cundinamarca' },
  { code: '94', name: 'Guainía' },
  { code: '95', name: 'Guaviare' },
  { code: '41', name: 'Huila' },
  { code: '44', name: 'La Guajira' },
  { code: '47', name: 'Magdalena' },
  { code: '50', name: 'Meta' },
  { code: '52', name: 'Nariño' },
  { code: '54', name: 'Norte de Santander' },
  { code: '86', name: 'Putumayo' },
  { code: '63', name: 'Quindío' },
  { code: '66', name: 'Risaralda' },
  { code: '68', name: 'Santander' },
  { code: '70', name: 'Sucre' },
  { code: '73', name: 'Tolima' },
  { code: '76', name: 'Valle del Cauca' },
  { code: '97', name: 'Vaupés' },
  { code: '99', name: 'Vichada' },
] as const;

export const COLOMBIA_MUNICIPALITIES: readonly MunicipalityOption[] = [
  { code: '91001', departmentCode: '91', name: 'Leticia' },
  { code: '05001', departmentCode: '05', name: 'Medellín' },
  { code: '05088', departmentCode: '05', name: 'Bello' },
  { code: '05266', departmentCode: '05', name: 'Envigado' },
  { code: '05360', departmentCode: '05', name: 'Itagüí' },
  { code: '81001', departmentCode: '81', name: 'Arauca' },
  { code: '88001', departmentCode: '88', name: 'San Andrés' },
  { code: '08001', departmentCode: '08', name: 'Barranquilla' },
  { code: '08758', departmentCode: '08', name: 'Soledad' },
  { code: '11001', departmentCode: '11', name: 'Bogotá, D.C.' },
  { code: '13001', departmentCode: '13', name: 'Cartagena de Indias' },
  { code: '15001', departmentCode: '15', name: 'Tunja' },
  { code: '17001', departmentCode: '17', name: 'Manizales' },
  { code: '18001', departmentCode: '18', name: 'Florencia' },
  { code: '85001', departmentCode: '85', name: 'Yopal' },
  { code: '19001', departmentCode: '19', name: 'Popayán' },
  { code: '20001', departmentCode: '20', name: 'Valledupar' },
  { code: '27001', departmentCode: '27', name: 'Quibdó' },
  { code: '23001', departmentCode: '23', name: 'Montería' },
  { code: '25175', departmentCode: '25', name: 'Chía' },
  { code: '25754', departmentCode: '25', name: 'Soacha' },
  { code: '25899', departmentCode: '25', name: 'Zipaquirá' },
  { code: '94001', departmentCode: '94', name: 'Inírida' },
  { code: '95001', departmentCode: '95', name: 'San José del Guaviare' },
  { code: '41001', departmentCode: '41', name: 'Neiva' },
  { code: '44001', departmentCode: '44', name: 'Riohacha' },
  { code: '47001', departmentCode: '47', name: 'Santa Marta' },
  { code: '50001', departmentCode: '50', name: 'Villavicencio' },
  { code: '52001', departmentCode: '52', name: 'Pasto' },
  { code: '54001', departmentCode: '54', name: 'Cúcuta' },
  { code: '86001', departmentCode: '86', name: 'Mocoa' },
  { code: '63001', departmentCode: '63', name: 'Armenia' },
  { code: '66001', departmentCode: '66', name: 'Pereira' },
  { code: '68001', departmentCode: '68', name: 'Bucaramanga' },
  { code: '68276', departmentCode: '68', name: 'Floridablanca' },
  { code: '70001', departmentCode: '70', name: 'Sincelejo' },
  { code: '73001', departmentCode: '73', name: 'Ibagué' },
  { code: '76001', departmentCode: '76', name: 'Cali' },
  { code: '76520', departmentCode: '76', name: 'Palmira' },
  { code: '97001', departmentCode: '97', name: 'Mitú' },
  { code: '99001', departmentCode: '99', name: 'Puerto Carreño' },
] as const;

export function getDepartmentName(code?: string): string {
  if (!code) return 'Colombia';
  return COLOMBIA_DEPARTMENTS.find((d) => d.code === code)?.name ?? `Depto ${code}`;
}

export function getMunicipalityName(code?: string): string {
  if (!code) return '';
  return COLOMBIA_MUNICIPALITIES.find((m) => m.code === code)?.name ?? `Municipio ${code}`;
}

export function getMunicipalitiesForDepartment(departmentCode: string): MunicipalityOption[] {
  if (!departmentCode) return [];
  const named = new Map(
    COLOMBIA_MUNICIPALITIES.filter((m) => m.departmentCode === departmentCode).map((m) => [m.code, m]),
  );
  return COLOMBIA_MUNICIPALITY_CODE_LIST
    .filter((code) => code.startsWith(departmentCode))
    .map((code) => named.get(code) ?? { code, departmentCode, name: 'Municipio' });
}

const municipalityCodes = new Set(COLOMBIA_MUNICIPALITY_CODE_LIST);

export function isKnownMunicipality(departmentCode: string, municipalityCode: string): boolean {
  return departmentCode.length === 2 &&
    municipalityCode.startsWith(departmentCode) && municipalityCodes.has(municipalityCode);
}
