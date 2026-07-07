import Link from 'next/link';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/public/login-form';

export const metadata: Metadata = { title: 'Logga in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="flex min-h-screen flex-col bg-navy">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16">
        <Link href="/" className="mb-8 text-center text-lg font-semibold text-white">
          AI Visibility Snapshot
        </Link>
        <div className="rounded-xl border border-line bg-white p-6 shadow-lg sm:p-8">
          <h1 className="text-xl font-semibold text-navy">Logga in</h1>
          <p className="mt-1 text-sm text-muted">
            Kundportal och administration.
          </p>
          <div className="mt-6">
            <LoginForm next={next} />
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-white/50">
          Har du beställt en rapport men saknar inloggning? Kontakta oss så hjälper vi dig.
        </p>
      </div>
    </div>
  );
}
