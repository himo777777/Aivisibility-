import type { Metadata } from 'next';
import { FullSnapshotForm } from '@/components/public/full-snapshot-form';

export const metadata: Metadata = { title: 'Beställ Full Snapshot' };

export default function FullSnapshotPage() {
  return (
    <div className="bg-section">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
          Beställ Full Snapshot
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          25 AI-frågor, 3 konkurrenter, synlighetspoäng, 10 prioriterade åtgärder och en 30 dagars
          handlingsplan. Pris: 4 900 kr exkl. moms. Leverans inom 48 timmar efter betalning och
          komplett underlag.
        </p>
        <div className="mt-10 rounded-xl border border-line bg-white p-6 sm:p-8">
          <FullSnapshotForm />
        </div>
      </div>
    </div>
  );
}
