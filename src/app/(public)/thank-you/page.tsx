import Link from 'next/link';
import type { Metadata } from 'next';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Tack' };

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const isPreview = type === 'preview';

  return (
    <div className="bg-section">
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/10">
          <span className="text-2xl text-accent-dark">✓</span>
        </div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-navy">
          {isPreview ? 'Tack! Din preview-förfrågan är mottagen.' : 'Tack för din beställning!'}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          {isPreview
            ? 'Vi testar 5 AI-frågor för ditt företag och återkommer via e-post med en kort sammanfattning, normalt inom några arbetsdagar.'
            : 'Din beställning är registrerad. Vi återkommer via e-post med betalningsinstruktioner och nästa steg. Analysen startar när betalning och komplett underlag finns på plats.'}
        </p>
        <p className="mt-4 text-sm text-muted">
          Detta är en synlighetsanalys – ingen rankinggaranti.
        </p>
        <Link href="/" className="mt-8 inline-block">
          <Button variant="outline">Tillbaka till startsidan</Button>
        </Link>
      </div>
    </div>
  );
}
