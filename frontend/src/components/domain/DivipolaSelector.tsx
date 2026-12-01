import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import {
  COLOMBIA_DEPARTMENTS,
  getMunicipalitiesForDepartment,
  type MunicipalityOption,
} from '@/lib/divipola';

export interface DivipolaSelectorProps {
  departmentCode: string;
  municipalityCode: string;
  onDepartmentChange: (departmentCode: string) => void;
  onMunicipalityChange: (municipalityCode: string) => void;
  municipalities?: MunicipalityOption[];
  allowEmpty?: boolean;
  required?: boolean;
  disabled?: boolean;
  departmentError?: string;
  municipalityError?: string;
  idPrefix?: string;
  resetMunicipalityOnDepartmentChange?: boolean;
}

export function DivipolaSelector({
  departmentCode,
  municipalityCode,
  onDepartmentChange,
  onMunicipalityChange,
  municipalities,
  allowEmpty = true,
  required = false,
  disabled = false,
  departmentError,
  municipalityError,
  idPrefix = 'divipola',
  resetMunicipalityOnDepartmentChange = true,
}: DivipolaSelectorProps) {
  const deptId = `${idPrefix}-department`;
  const muniId = `${idPrefix}-municipality`;

  const availableMunicipalities = municipalities
    ? municipalities.filter((m) => !departmentCode || m.departmentCode === departmentCode)
    : getMunicipalitiesForDepartment(departmentCode);

  const handleDepartmentSelect = (nextDept: string) => {
    onDepartmentChange(nextDept);
    if (resetMunicipalityOnDepartmentChange) onMunicipalityChange('');
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor={deptId}>
          Departamento {required ? <span aria-hidden="true">*</span> : null}
        </Label>
        <Select
          id={deptId}
          value={departmentCode}
          disabled={disabled}
          aria-required={required}
          aria-invalid={Boolean(departmentError)}
          aria-describedby={departmentError ? `${deptId}-error` : undefined}
          onChange={(e) => handleDepartmentSelect(e.target.value)}
        >
          <option value="">{allowEmpty ? 'Todos los departamentos' : 'Selecciona un departamento'}</option>
          {COLOMBIA_DEPARTMENTS.map((dept) => (
            <option key={dept.code} value={dept.code}>
              {dept.name} ({dept.code})
            </option>
          ))}
        </Select>
        {departmentError ? (
          <p id={`${deptId}-error`} role="alert" className="text-xs font-medium text-error">
            {departmentError}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={muniId}>
          Municipio / Ciudad {required ? <span aria-hidden="true">*</span> : null}
        </Label>
        <Select
          id={muniId}
          value={municipalityCode}
          disabled={disabled || !departmentCode}
          aria-required={required}
          aria-invalid={Boolean(municipalityError)}
          aria-describedby={municipalityError ? `${muniId}-error` : undefined}
          onChange={(e) => onMunicipalityChange(e.target.value)}
        >
          <option value="">
            {!departmentCode
              ? 'Elige primero departamento'
              : allowEmpty
                ? 'Todos los municipios'
                : 'Selecciona un municipio'}
          </option>
          {availableMunicipalities.map((muni) => (
            <option key={muni.code} value={muni.code}>
              {muni.name} ({muni.code})
            </option>
          ))}
        </Select>
        {municipalityError ? (
          <p id={`${muniId}-error`} role="alert" className="text-xs font-medium text-error">
            {municipalityError}
          </p>
        ) : null}
      </div>
    </div>
  );
}
