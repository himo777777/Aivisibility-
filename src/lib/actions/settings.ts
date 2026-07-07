'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import { appSettingsSchema } from '@/lib/zod-schemas';
import { PUBLIC_DISCLAIMER } from '@/lib/constants';
import type { ActionResult } from './types';

const SETTINGS_ID = 'singleton';

export async function getAppSettings() {
  const existing = await prisma.appSettings.findUnique({ where: { id: SETTINGS_ID } });
  if (existing) return existing;
  return prisma.appSettings.create({
    data: { id: SETTINGS_ID, disclaimerText: PUBLIC_DISCLAIMER },
  });
}

export async function updateAppSettings(formData: FormData): Promise<ActionResult> {
  await assertAdmin();

  const obj: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string') obj[key] = value;
  }
  const parsed = appSettingsSchema.safeParse(obj);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga fält.' };
  }

  await prisma.appSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, ...parsed.data },
    update: parsed.data,
  });

  revalidatePath('/admin/settings');
  revalidatePath('/admin');
  return { ok: true };
}
