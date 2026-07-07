'use server';

import { redirect } from 'next/navigation';
import { authenticate, clearSessionCookie, setSessionCookie } from '@/lib/auth';
import { loginSchema } from '@/lib/zod-schemas';
import type { UserRole } from '@/lib/constants';
import type { ActionResult } from './types';

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Ogiltiga uppgifter.' };
  }

  const user = await authenticate(parsed.data.email, parsed.data.password);
  if (!user) {
    return { ok: false, error: 'Fel e-postadress eller lösenord.' };
  }

  await setSessionCookie({
    userId: user.id,
    role: user.role as UserRole,
    name: user.name,
    email: user.email,
  });

  const next = formData.get('next');
  const target =
    typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
      ? next
      : user.role === 'admin'
        ? '/admin'
        : '/dashboard';
  redirect(target);
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect('/');
}
