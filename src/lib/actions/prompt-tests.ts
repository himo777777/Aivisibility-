'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { assertAdmin } from '@/lib/auth';
import { getAiProvider } from '@/lib/ai/provider';
import { validatePromptTestResult } from '@/lib/guardrails';
import { generateQuestionsSchema, promptTestUpdateSchema } from '@/lib/zod-schemas';
import type { ActionResult } from './types';

// ---------------------------------------------------------------------------
// Question generation (Flows 3 & 4)
//
// Creates PLANNED test questions only: customerMentioned = not_tested and all
// result fields empty. Results must be entered manually after real testing.
// ---------------------------------------------------------------------------

export async function generateQuestions(input: {
  businessId: string;
  count: number;
  mode: 'append' | 'replace';
}): Promise<ActionResult> {
  await assertAdmin();

  const parsed = generateQuestionsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltig förfrågan.' };
  }
  const { businessId, count, mode } = parsed.data;

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    include: { competitors: true, promptTests: { select: { id: true, question: true, customerMentioned: true, rawAnswer: true } } },
  });
  if (!business) return { ok: false, error: 'Företaget hittades inte.' };

  let warning: string | undefined;
  if (mode === 'replace') {
    // Only untested questions without raw answers are replaced – entered test
    // results are never destroyed.
    const removable = business.promptTests.filter(
      (t) => t.customerMentioned === 'not_tested' && !(t.rawAnswer && t.rawAnswer.trim().length > 0)
    );
    await prisma.promptTest.deleteMany({ where: { id: { in: removable.map((t) => t.id) } } });
    const kept = business.promptTests.length - removable.length;
    if (kept > 0) {
      warning = `${kept} frågor med inmatade resultat behölls och ersattes inte.`;
    }
  }

  const existing =
    mode === 'append'
      ? business.promptTests.map((t) => t.question)
      : business.promptTests
          .filter((t) => !(t.customerMentioned === 'not_tested' && !(t.rawAnswer && t.rawAnswer.trim().length > 0)))
          .map((t) => t.question);

  const provider = getAiProvider();
  const questions = await provider.generateQuestions({
    companyName: business.companyName,
    industry: business.industry,
    city: business.city,
    mainServices: business.mainServices,
    competitors: business.competitors.map((c) => c.competitorName),
    count,
    existingQuestions: existing,
  });

  if (questions.length < count) {
    return {
      ok: false,
      error: `Kunde bara generera ${questions.length} unika frågor (${count} begärdes). Lägg till fler tjänster eller konkurrenter för större variation.`,
    };
  }

  await prisma.promptTest.createMany({
    data: questions.map((q) => ({
      businessId,
      question: q,
      aiSystem: 'Other',
      customerMentioned: 'not_tested',
      rawAnswer: null,
      answerSummary: null,
      sourcesOrSignals: null,
    })),
  });

  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true, warning };
}

// ---------------------------------------------------------------------------
// Manual result entry (Flows 5 & 6) – guardrails enforced server-side
// ---------------------------------------------------------------------------

export async function updatePromptTest(
  promptTestId: string,
  input: Record<string, unknown>
): Promise<ActionResult> {
  await assertAdmin();

  const parsed = promptTestUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga fält.' };
  }
  const d = parsed.data;

  const test = await prisma.promptTest.findUnique({
    where: { id: promptTestId },
    include: { business: { select: { id: true, isDemo: true } } },
  });
  if (!test) return { ok: false, error: 'Testfrågan hittades inte.' };

  const guard = validatePromptTestResult(
    { customerMentioned: d.customerMentioned, rawAnswer: d.rawAnswer, answerSummary: d.answerSummary },
    { isDemo: test.business.isDemo }
  );
  if (!guard.ok) return { ok: false, error: guard.error };

  await prisma.promptTest.update({
    where: { id: promptTestId },
    data: {
      question: d.question,
      aiSystem: d.aiSystem,
      rawAnswer: d.rawAnswer && d.rawAnswer.trim().length > 0 ? d.rawAnswer : null,
      customerMentioned: d.customerMentioned,
      customerPosition: d.customerPosition || null,
      competitorsMentioned: d.competitorsMentioned || null,
      answerSummary: d.answerSummary || null,
      sourcesOrSignals: d.sourcesOrSignals || null,
      notes: d.notes || null,
    },
  });

  revalidatePath(`/admin/businesses/${test.business.id}`);
  return { ok: true };
}

export async function bulkUpdatePromptTests(
  updates: Array<{ id: string; input: Record<string, unknown> }>
): Promise<ActionResult & { failed?: Array<{ id: string; error: string }> }> {
  await assertAdmin();

  const failed: Array<{ id: string; error: string }> = [];
  for (const u of updates) {
    const result = await updatePromptTest(u.id, u.input);
    if (!result.ok) failed.push({ id: u.id, error: result.error ?? 'Okänt fel' });
  }

  if (failed.length > 0) {
    return {
      ok: false,
      error: `${failed.length} av ${updates.length} rader kunde inte sparas.`,
      failed,
    };
  }
  return { ok: true };
}

export async function deletePromptTest(promptTestId: string): Promise<ActionResult> {
  await assertAdmin();
  const test = await prisma.promptTest.findUnique({
    where: { id: promptTestId },
    select: { businessId: true },
  });
  if (!test) return { ok: false, error: 'Testfrågan hittades inte.' };
  await prisma.promptTest.delete({ where: { id: promptTestId } });
  revalidatePath(`/admin/businesses/${test.businessId}`);
  return { ok: true };
}

export async function addPromptTest(businessId: string, question: string): Promise<ActionResult> {
  await assertAdmin();
  if (!question || question.trim().length < 5) {
    return { ok: false, error: 'Frågan är för kort.' };
  }
  await prisma.promptTest.create({
    data: { businessId, question: question.trim(), aiSystem: 'Other', customerMentioned: 'not_tested' },
  });
  revalidatePath(`/admin/businesses/${businessId}`);
  return { ok: true };
}
