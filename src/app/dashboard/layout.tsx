import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { logoutAction } from '@/lib/actions/auth';
import { Button } from '@/components/ui/button';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireUser();

  return (
    <div className="flex min-h-screen flex-col bg-section">
      <header className="border-b border-white/10 bg-navy text-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-sm font-semibold tracking-tight">
            AI Visibility Snapshot
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-white/60 sm:block">{session.email}</span>
            <form action={logoutAction}>
              <Button variant="ghost" size="sm" className="text-white/80 hover:bg-white/10 hover:text-white">
                Logga ut
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
