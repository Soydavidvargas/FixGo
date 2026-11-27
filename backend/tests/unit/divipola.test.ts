import { describe, expect, it } from 'vitest';
import {
  COLOMBIA_DEPARTMENT_CODES,
  isValidDepartmentCode,
  isValidDivipolaPair,
  isValidMunicipalityCode,
} from '../../src/config/divipola.js';

describe('DIVIPOLA geographic validation', () => {
  it('recognizes all 33 Colombian department codes', () => {
    expect(COLOMBIA_DEPARTMENT_CODES.size).toBe(33);
    expect(isValidDepartmentCode('11')).toBe(true); // Bogotá D.C.
    expect(isValidDepartmentCode('05')).toBe(true); // Antioquia
    expect(isValidDepartmentCode('76')).toBe(true); // Valle del Cauca
    expect(isValidDepartmentCode('00')).toBe(false);
    expect(isValidDepartmentCode('999')).toBe(false);
  });

  it('validates municipality code format and department prefix consistency', () => {
    expect(isValidMunicipalityCode('11001')).toBe(true);
    expect(isValidMunicipalityCode('05001')).toBe(true);
    expect(isValidMunicipalityCode('11000')).toBe(false);
    expect(isValidMunicipalityCode('1100')).toBe(false);

    expect(isValidDivipolaPair('11', '11001')).toBe(true);
    expect(isValidDivipolaPair('05', '05001')).toBe(true);
    expect(isValidDivipolaPair('11', '05001')).toBe(false);
    expect(isValidDivipolaPair('00', '00001')).toBe(false);
  });
});
