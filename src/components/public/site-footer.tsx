import Link from 'next/link';
import { PUBLIC_DISCLAIMER } from '@/lib/constants';

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-navy text-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="text-base font-semibold">AI Visibility Snapshot</p>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              Vi testar om ditt företag syns när potentiella kunder frågar AI efter leverantörer i
              din bransch och stad.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-white/60">Tjänster</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/free-preview" className="text-white/80 hover:text-white">
                  Gratis 5 frågors preview
                </Link>
              </li>
              <li>
                <Link href="/full-snapshot" className="text-white/80 hover:text-white">
                  Full Snapshot – 25 frågor
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-white/80 hover:text-white">
                  Priser
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-white/60">Konto</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/login" className="text-white/80 hover:text-white">
                  Logga in
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-white/80 hover:text-white">
                  Kundportal
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t border-white/10 pt-6 text-xs leading-relaxed text-white/50">
          {PUBLIC_DISCLAIMER}
        </p>
      </div>
    </footer>
  );
}
