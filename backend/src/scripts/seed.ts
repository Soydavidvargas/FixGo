import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { loadEnv } from '../config/env.js';
import { createLogger } from '../config/logger.js';
import { CategoryModel } from '../models/category.model.js';
import { ServiceModel } from '../models/service.model.js';
import { TechnicianProfileModel } from '../models/technicianProfile.model.js';
import { UserModel } from '../models/user.model.js';
import { hashPassword } from '../services/auth.service.js';

interface SeedCategorySpec {
  name: string;
  slug: string;
  description: string;
  services: readonly { name: string; description: string }[];
}

/**
 * SRS p. 10 authoritative seed catalog: 3 categories and 12 services.
 */
export const SEED_CATALOG: readonly SeedCategorySpec[] = [
  {
    name: 'Electricidad',
    slug: 'electricidad',
    description: 'Instalación, diagnóstico y mantenimiento de redes eléctricas residenciales.',
    services: [
      { name: 'Luminarias', description: 'Instalación y reemplazo de lámparas y puntos de luz.' },
      {
        name: 'Tomacorrientes',
        description: 'Cambio e instalación de tomas corrientes e interruptores.',
      },
      { name: 'Fallas eléctricas', description: 'Revisión de cortos circuitos y breakers.' },
      {
        name: 'Mantenimiento eléctrico',
        description: 'Revisión preventiva de tableros y cableado del hogar.',
      },
    ],
  },
  {
    name: 'Plomería',
    slug: 'plomeria',
    description: 'Atención de fugas, grifería, tuberías y aparatos sanitarios.',
    services: [
      {
        name: 'Fugas',
        description: 'Detección y reparación de fugas de agua visibles o internas.',
      },
      { name: 'Grifería', description: 'Cambio e instalación de llaves, mezcladores y duchas.' },
      {
        name: 'Destape de tuberías',
        description: 'Desobstrucción de sifones, lavaplatos y desagües.',
      },
      {
        name: 'Sanitarios',
        description: 'Mantenimiento e instalación de sanitarios y válvulas de descarga.',
      },
    ],
  },
  {
    name: 'Mantenimiento',
    slug: 'mantenimiento',
    description: 'Mejoras locativas, pintura, montaje y reparaciones generales del hogar.',
    services: [
      { name: 'Pintura', description: 'Pintura interior de muros, techos y retoques.' },
      {
        name: 'Montaje de muebles',
        description: 'Armado e instalación segura de muebles y repisas.',
      },
      { name: 'Puertas', description: 'Ajuste de bisagras, chapas y puertas residenciales.' },
      {
        name: 'Mantenimiento general',
        description: 'Reparaciones menores y ajustes locativos varios.',
      },
    ],
  },
];

export interface SeedOptions {
  includeDemoAccounts?: boolean;
}

/**
 * Idempotently seeds the 3 categories and 12 services (and fictitious demo users when enabled).
 */
export async function seedCatalogAndDemoData(options: SeedOptions = {}): Promise<void> {
  const categoryIdsBySlug = new Map<string, string>();

  for (const catSpec of SEED_CATALOG) {
    const categoryDoc = await CategoryModel.findOneAndUpdate(
      { slug: catSpec.slug },
      {
        $setOnInsert: {
          name: catSpec.name,
          slug: catSpec.slug,
          description: catSpec.description,
          active: true,
        },
      },
      { upsert: true, returnDocument: 'after' },
    ).lean();

    if (!categoryDoc) {
      continue;
    }

    categoryIdsBySlug.set(catSpec.slug, categoryDoc._id.toString());

    for (const srvSpec of catSpec.services) {
      await ServiceModel.findOneAndUpdate(
        { categoryId: categoryDoc._id, name: srvSpec.name },
        {
          $setOnInsert: {
            categoryId: categoryDoc._id,
            name: srvSpec.name,
            description: srvSpec.description,
            active: true,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );
    }
  }

  if (!options.includeDemoAccounts) {
    return;
  }

  // Strictly fictitious demo accounts (RNF-015) only for local development.
  const demoPasswordHash = await hashPassword('FixGoDemoPass2026!');
  const now = new Date();

  await UserModel.findOneAndUpdate(
    { email: 'cliente.demo@example.com' },
    {
      $setOnInsert: {
        name: 'Cliente Demo FixGo',
        email: 'cliente.demo@example.com',
        passwordHash: demoPasswordHash,
        role: 'CLIENT',
        active: true,
        consentAt: now,
      },
    },
    { upsert: true, returnDocument: 'after' },
  );

  const tech1 = await UserModel.findOneAndUpdate(
    { email: 'tecnico.electricidad@example.com' },
    {
      $setOnInsert: {
        name: 'Andrés Demo Electricidad',
        email: 'tecnico.electricidad@example.com',
        passwordHash: demoPasswordHash,
        role: 'TECHNICIAN',
        active: true,
        consentAt: now,
      },
    },
    { upsert: true, returnDocument: 'after' },
  ).lean();

  const tech2 = await UserModel.findOneAndUpdate(
    { email: 'tecnico.plomeria@example.com' },
    {
      $setOnInsert: {
        name: 'Sofía Demo Plomería',
        email: 'tecnico.plomeria@example.com',
        passwordHash: demoPasswordHash,
        role: 'TECHNICIAN',
        active: true,
        consentAt: now,
      },
    },
    { upsert: true, returnDocument: 'after' },
  ).lean();

  const elecId = categoryIdsBySlug.get('electricidad');
  const plomId = categoryIdsBySlug.get('plomeria');
  const mantId = categoryIdsBySlug.get('mantenimiento');

  if (tech1 && elecId && mantId) {
    await TechnicianProfileModel.findOneAndUpdate(
      { userId: tech1._id },
      {
        $setOnInsert: {
          userId: tech1._id,
          specialtyIds: [elecId, mantId],
          departmentCode: '11',
          municipalityCode: '11001',
          available: true,
          bio: 'Técnico electricista residencial de demostración en Bogotá.',
          experienceYears: 6,
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
  }

  if (tech2 && plomId) {
    await TechnicianProfileModel.findOneAndUpdate(
      { userId: tech2._id },
      {
        $setOnInsert: {
          userId: tech2._id,
          specialtyIds: [plomId],
          departmentCode: '05',
          municipalityCode: '05001',
          available: true,
          bio: 'Especialista en plomería residencial de demostración en Medellín.',
          experienceYears: 4,
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
  }
}

async function runCli(): Promise<void> {
  const env = loadEnv();
  const logger = createLogger({ level: env.LOG_LEVEL, env: env.NODE_ENV });
  await connectDatabase(env.MONGODB_URI, logger);
  try {
    await seedCatalogAndDemoData({
      includeDemoAccounts: env.NODE_ENV === 'development',
    });
    logger.info('Seed de catálogo FixGo ejecutado correctamente');
  } finally {
    await disconnectDatabase(logger);
  }
}

const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runCli().catch((error: unknown) => {
    const logger = createLogger({ level: 'error', env: 'development' });
    logger.error(
      { errName: error instanceof Error ? error.name : 'UnknownError' },
      'Error ejecutando seed de catálogo',
    );
    process.exit(1);
  });
}
