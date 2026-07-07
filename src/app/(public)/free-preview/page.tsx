import type { Metadata } from 'next';
import { FreePreviewForm } from '@/components/public/free-preview-form';

export const metadata: Metadata = { title: 'Gratis 5 frågors preview' };

export default function FreePreviewPage() {
  return (
    <div className="bg-section">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
          Få gratis 5 frågors preview
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Vi testar 5 AI-frågor för ditt företag och skickar en kort sammanfattning: om ni nämns,
          vilka konkurrenter som syns och vilken digital signal som verkar saknas mest. Ingen
          kostnad, ingen bindning.
        </p>
        <div className="mt-10 rounded-xl border border-line bg-white p-6 sm:p-8">
          <FreePreviewForm />
        </div>
        <p className="mt-6 text-xs leading-relaxed text-muted">
          Synlighetsanalys. Ingen rankinggaranti. Manuell kvalitetssäkring innan leverans.
        </p>
      </div>
    </div>
  );
}
