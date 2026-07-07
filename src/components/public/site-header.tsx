import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { Button } from '@/components/ui/button';

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="text-base font-semibold tracking-tight sm:text-lg">
          AI Visibility Snapshot
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/pricing"
            className="hidden rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white sm:block"
          >
            Priser
          </Link>
          <Link
            href="/free-preview"
            className="hidden rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white md:block"
          >
            Gratis preview
          </Link>
          {session ? (
            <Link href={session.role === 'admin' ? '/admin' : '/dashboard'}>
              <Button variant="accent" size="sm">
                {session.role === 'admin' ? 'Admin' : 'Min sida'}
              </Button>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white"
              >
                Logga in
              </Link>
              <Link href="/full-snapshot">
                <Button variant="accent" size="sm">
                  Beställ rapport
                </Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
