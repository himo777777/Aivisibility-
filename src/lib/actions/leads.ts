'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import {
  businessUpdateSchema,
  freePreviewSchema,
  fullSnapshotSchema,
  manualLeadSchema,
} from '@/lib/zod-schemas';
import type { ActionResult } from './types';

function formToObject(formData: FormData): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string') obj[key] = value;
  }
  // Checkboxes arrive as "on" or are missing entirely
  obj.consent = formData.get('consent') === 'on' || formData.get('consent') === 'true';
  obj.disclaimerAccepted =
    formData.get('disclaimerAccepted') === 'on' || formData.get('disclaimerAccepted') === 'true';
  return obj;
}

// ---------------------------------------------------------------------------
// Public: Free Preview request (Flow 1)
// ---------------------------------------------------------------------------

export async function submitFreePreview(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = freePreviewSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Kontrollera formuläret.' };
  }
  const d = parsed.data;

  const business = await prisma.business.create({
    data: {
      companyName: d.companyName,
      websiteUrl: d.websiteUrl,
      industry: d.industry,
      city: d.city,
      country: d.country || 'Sverige',
      contactName: d.contactName,
      contactEmail: d.contactEmail.toLowerCase(),
      mainServices: d.mainService || null,
      packageType: 'free_preview',
      paymentStatus: 'unpaid',
      workflowStatus: 'preview_requested',
      competitors:
        d.competitorName && d.competitorName.length > 0
          ? {
              create: [
                {
                  competitorName: d.competitorName,
                  competitorWebsite: d.competitorWebsite ?? null,
                  competitorCity: d.city,
                },
              ],
            }
          : undefined,
      leadSources: {
        create: [{ sourceType: 'other', notes: 'Inskickad via free preview-formuläret' }],
      },
    },
  });

  revalidatePath('/admin');
  redirect(`/thank-you?type=preview&ref=${business.id}`);
}

// ---------------------------------------------------------------------------
// Public: Full Snapshot order (Flow 2)
// ---------------------------------------------------------------------------

export async function submitFullSnapshot(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = fullSnapshotSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Kontrollera formuläret.' };
  }
  const d = parsed.data;

  const competitors = [
    { name: d.competitor1Name, website: d.competitor1Website },
    { name: d.competitor2Name, website: d.competitor2Website },
    { name: d.competitor3Name, website: d.competitor3Website },
  ].filter((c): c is { name: string; website: string | undefined } => !!c.name && c.name.length > 0);

  const business = await prisma.business.create({
    data: {
      companyName: d.companyName,
      websiteUrl: d.websiteUrl,
      industry: d.industry,
      city: d.city,
      country: d.country || 'Sverige',
      contactName: d.contactName,
      contactEmail: d.contactEmail.toLowerCase(),
      phone: d.phone || null,
      mainServices: d.mainServices,
      targetCustomerType: d.targetCustomerType || null,
      preferredReportLanguage: d.preferredReportLanguage,
      packageType: 'full_snapshot',
      paymentStatus: 'pending',
      workflowStatus: 'waiting_for_payment',
      notes: d.specialNotes ? `Kundens noteringar: ${d.specialNotes}` : null,
      competitors: {
        create: competitors.map((c) => ({
          competitorName: c.name,
          competitorWebsite: c.website ?? null,
          competitorCity: d.city,
        })),
      },
      leadSources: {
        create: [{ sourceType: 'other', notes: 'Inskickad via full snapshot-beställningen' }],
      },
    },
  });

  revalidatePath('/admin');
  redirect(`/payment/${business.id}`);
}

// ---------------------------------------------------------------------------
// Admin: manual lead creation
// ---------------------------------------------------------------------------

export async function createManualLead(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  await assertAdmin();

  const obj: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string' && value.length > 0) obj[key] = value;
  }
  const parsed = manualLeadSchema.safeParse(obj);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Kontrollera formuläret.' };
  }
  const d = parsed.data;

  const business = await prisma.business.create({
    data: {
      companyName: d.companyName,
      websiteUrl: d.websiteUrl,
      industry: d.industry,
      city: d.city,
      country: d.country || 'Sverige',
      contactName: d.contactName ?? '',
      contactEmail: d.contactEmail.toLowerCase(),
      phone: d.phone || null,
      packageType: d.packageType,
      paymentStatus: 'unpaid',
      workflowStatus: 'new_lead',
      notes: d.notes || null,
      leadSources: {
        create: [
          {
            sourceType: d.sourceType,
            sourceUrl: d.sourceUrl || null,
            leadQualityScore: d.leadQualityScore,
            notes: 'Manuellt skapad av admin',
          },
        ],
      },
    },
  });

  revalidatePath('/admin');
  redirect(`/admin/businesses/${business.id}`);
}

// ---------------------------------------------------------------------------
// Admin: update business + internal notes
// ---------------------------------------------------------------------------

export async function updateBusiness(businessId: string, formData: FormData): Promise<ActionResult> {
  await assertAdmin();

  const obj: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string') obj[key] = value;
  }
  const parsed = businessUpdateSchema.safeParse(obj);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Kontrollera formuläret.' };
  }
  const d = parsed.data;

  await prisma.business.update({
    where: { id: businessId },
    data: {
      companyName: d.companyName,
      websiteUrl: d.websiteUrl,
      industry: d.industry,
      city: d.city,
      country: d.country,
      contactName: d.contactName ?? '',
      contactEmail: d.contactEmail.toLowerCase(),
      phone: d.phone || null,
      mainServices: d.mainServices || null,
      targetCustomerType: d.targetCustomerType || null,
      preferredReportLanguage: d.preferredReportLanguage,
      packageType: d.packageType,
    },
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  revalidatePath('/admin');
  return { ok: true };
}

export async function updateInternalNotes(businessId: string, notes: string): Promise<ActionResult> {
  await assertAdmin();
  await prisma.business.update({ where: { id: businessId }, data: { notes } });
  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true };
}
