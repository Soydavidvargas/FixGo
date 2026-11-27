import { COLOMBIA_MUNICIPALITY_CODE_LIST } from './divipola.data.js';

/**
 * Valid Colombian DIVIPOLA department codes (32 departments + Bogotá D.C. = 33).
 */
export const COLOMBIA_DEPARTMENT_CODES: ReadonlySet<string> = new Set([
  '05', // Antioquia
  '08', // Atlántico
  '11', // Bogotá, D.C.
  '13', // Bolívar
  '15', // Boyacá
  '17', // Caldas
  '18', // Caquetá
  '19', // Cauca
  '20', // Cesar
  '23', // Córdoba
  '25', // Cundinamarca
  '27', // Chocó
  '41', // Huila
  '44', // La Guajira
  '47', // Magdalena
  '50', // Meta
  '52', // Nariño
  '54', // Norte de Santander
  '63', // Quindío
  '66', // Risaralda
  '68', // Santander
  '70', // Sucre
  '73', // Tolima
  '76', // Valle del Cauca
  '81', // Arauca
  '85', // Casanare
  '86', // Putumayo
  '88', // Archipiélago de San Andrés, Providencia y Santa Catalina
  '91', // Amazonas
  '94', // Guainía
  '95', // Guaviare
  '97', // Vaupés
  '99', // Vichada
]);

/**
 * Official DANE DIVIPOLA municipality codes (1,122 municipalities across Colombia).
 */
export const COLOMBIA_MUNICIPALITY_CODES: ReadonlySet<string> = new Set(
  COLOMBIA_MUNICIPALITY_CODE_LIST,
);

const DEPARTMENT_PATTERN = /^[0-9]{2}$/;
const MUNICIPALITY_PATTERN = /^[0-9]{5}$/;

export function isValidDepartmentCode(code: string): boolean {
  return DEPARTMENT_PATTERN.test(code) && COLOMBIA_DEPARTMENT_CODES.has(code);
}

export function isValidMunicipalityCode(code: string): boolean {
  return MUNICIPALITY_PATTERN.test(code) && COLOMBIA_MUNICIPALITY_CODES.has(code);
}

export function isValidDivipolaPair(departmentCode: string, municipalityCode: string): boolean {
  return (
    isValidDepartmentCode(departmentCode) &&
    isValidMunicipalityCode(municipalityCode) &&
    municipalityCode.startsWith(departmentCode)
  );
}
