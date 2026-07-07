import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { logoutAction } from '@/lib/actions/auth';
import { Button } from '@/components/ui/button';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col bg-section">
      <header className="border-b border-white/10 bg-navy text-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-sm font-semibold tracking-tight">
              AI Visibility Snapshot – Admin
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              <Link href="/admin" className="rounded-md px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white">
                Översikt
              </Link>
              <Link href="/admin?view=kanban" className="rounded-md px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white">
                Kanban
              </Link>
              <Link href="/admin/businesses/new" className="rounded-md px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white">
                Nytt lead
              </Link>
              <Link href="/admin/settings" className="rounded-md px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white">
                Inställningar
              </Link>
            </nav>
          </div>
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
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
