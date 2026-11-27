import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'yaml';

export type OpenApiDocument = Record<string, unknown>;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_OPENAPI_PATH = path.resolve(__dirname, '../../../openapi.yaml');

/**
 * Loads and parses the authoritative FixGo OpenAPI 3.0.3 YAML specification.
 */
export function loadOpenApiSpec(specPath: string = DEFAULT_OPENAPI_PATH): OpenApiDocument {
  const raw = fs.readFileSync(specPath, 'utf8');
  const parsed: unknown = yaml.parse(raw);

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`Especificación OpenAPI inválida en ${specPath}`);
  }

  return parsed as OpenApiDocument;
}
