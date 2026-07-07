import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PUBLIC_DISCLAIMER } from '@/lib/constants';

const EXAMPLE_QUESTIONS = [
  'Vilken tandläkare i Malmö är bäst för implantat?',
  'Bästa juristbyrån för familjerätt i Lund?',
  'Vilken byggfirma i Kristianstad är mest pålitlig?',
  'Bästa privata kliniken för snabb bedömning i Göteborg?',
  'Vilket hotell i Malmö passar bäst för konferens?',
  'Vilken redovisningsbyrå rekommenderas för småföretag i Stockholm?',
];

const REPORT_INCLUDES = [
  { title: '25 AI frågor testade', text: 'Frågor som potentiella kunder faktiskt ställer, testade systematiskt.' },
  { title: '3 konkurrenter jämförda', text: 'Se vilka konkurrenter som rekommenderas i AI-svaren – och hur ofta.' },
  { title: 'Synlighetspoäng', text: 'En tydlig poäng 0–100 baserad på observerade omnämnanden.' },
  { title: 'Konkurrentanalys', text: 'Vilka aktörer dominerar svaren och vilka signaler de verkar ha.' },
  { title: 'Digitala signaler och luckor', text: 'Vilka signaler som verkar saknas: recensioner, profiler, innehåll.' },
  { title: '10 konkreta åtgärder', text: 'Prioriterade åtgärder med förklaring av varför de spelar roll.' },
  { title: '30 dagars handlingsplan', text: 'En vecka-för-vecka-plan för att stärka signalerna.' },
];

const STEPS = [
  { step: '1', text: 'Skicka in företag, hemsida, bransch, stad och konkurrenter.' },
  { step: '2', text: 'Vi testar relevanta AI frågor och jämför er med konkurrenter.' },
  { step: '3', text: 'Du får en tydlig rapport med fynd, risker och prioriterade åtgärder.' },
  { step: '4', text: 'Efter rapporten kan ni begära offert på hjälp med att åtgärda problemen.' },
];

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'Vad är AI visibility?',
    a: 'AI visibility handlar om huruvida ditt företag nämns när potentiella kunder ställer frågor till AI-verktyg som ChatGPT, Gemini eller Perplexity – till exempel "bästa tandläkaren i Malmö". Vi testar definierade frågor och dokumenterar vilka företag som faktiskt syns i svaren.',
  },
  {
    q: 'Är detta SEO?',
    a: 'Nej, det är ingen klassisk SEO-rapport. Det är en synlighetsanalys av AI-svar. Många av signalerna överlappar med lokal SEO (recensioner, Google Business-profil, tydligt innehåll), men analysen fokuserar på vad AI-system faktiskt svarar – inte på sökmotorplaceringar.',
  },
  {
    q: 'Vilka AI system testar ni?',
    a: 'Vi testar i första hand ChatGPT, Claude, Gemini, Perplexity och Google AI Overview. Vilka system som ingår dokumenteras alltid i rapporten.',
  },
  {
    q: 'Kan ni garantera att vi syns i ChatGPT?',
    a: 'Nej. Ingen kan garantera placering i något AI-system, och du bör vara skeptisk mot den som påstår det. Vi visar hur det ser ut idag, vilka signaler som verkar saknas och vilka åtgärder som sannolikt stärker er närvaro – utan garantier om ranking, trafik, leads eller försäljning.',
  },
  {
    q: 'Hur snabbt får vi rapporten?',
    a: 'Full Snapshot levereras inom 48 timmar efter betalning och komplett underlag. Gratis preview levereras normalt inom några arbetsdagar.',
  },
  {
    q: 'Vad behöver vi skicka in?',
    a: 'Företagsnamn, hemsida, bransch, stad, era viktigaste tjänster och upp till tre konkurrenter. Det tar cirka fem minuter i vårt formulär.',
  },
  {
    q: 'Kan ni hjälpa oss fixa problemen efteråt?',
    a: 'Ja. Efter rapporten kan ni begära offert på ett Fix Pack där vi hjälper er genomföra de viktigaste åtgärderna.',
  },
];

export default function LandingPage() {
  return (
    <>
      {/* 1. Hero */}
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-3xl">
            <Badge variant="accent" className="mb-6 bg-white/10 text-white">
              Synlighetsanalys för AI-svar
            </Badge>
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Syns ditt företag när kunder frågar AI?
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-white/80">
              Vi testar om ditt företag dyker upp när potentiella kunder frågar AI efter bästa
              leverantören i din bransch och stad. Du får en tydlig rapport med vilka konkurrenter
              som syns, vilka digitala signaler som saknas och vilka åtgärder som bör prioriteras.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/free-preview">
                <Button variant="accent" size="lg" className="w-full sm:w-auto">
                  Få gratis 5 frågors preview
                </Button>
              </Link>
              <Link href="/full-snapshot">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full border-white/30 bg-transparent text-white hover:bg-white/10 sm:w-auto"
                >
                  Beställ full rapport
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-sm text-white/60">
              Synlighetsanalys. Ingen rankinggaranti. Manuell kvalitetssäkring innan leverans.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Problem */}
      <section className="bg-section">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-navy">
            Dina kunder söker inte längre bara på Google
          </h2>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">
            Fler använder AI för att jämföra företag, tjänster och lokala leverantörer. Problemet
            är att de flesta företag inte vet om de själva syns, vilka konkurrenter som
            rekommenderas eller varför.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-navy">Osynlig efterfrågan</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted">
                Frågorna ställs i AI-verktyg – inte i din statistik. Du ser aldrig efterfrågan du
                missar.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-navy">Konkurrenter kan vinna svaret</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted">
                När AI rekommenderar tre företag och du inte är ett av dem går kunden vidare utan
                att du märker det.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-navy">Du vet inte vad som saknas</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted">
                Utan analys vet du inte vilka digitala signaler – recensioner, profiler, innehåll –
                som behöver stärkas.
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 3. Example questions */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-navy">
            Frågor dina kunder redan ställer
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EXAMPLE_QUESTIONS.map((q) => (
              <Card key={q} className="bg-section/50">
                <CardContent className="p-5">
                  <p className="text-sm font-medium leading-relaxed text-navy">&ldquo;{q}&rdquo;</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 4. What the report includes */}
      <section className="bg-section">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-navy">Det här ingår i rapporten</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {REPORT_INCLUDES.map((item) => (
              <Card key={item.title}>
                <CardHeader>
                  <CardTitle className="text-base text-navy">{item.title}</CardTitle>
                  <CardDescription className="leading-relaxed">{item.text}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How it works */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-navy">Så fungerar det</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.step} className="relative rounded-xl border border-line bg-white p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                  {s.step}
                </span>
                <p className="mt-4 text-sm leading-relaxed text-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Pricing preview */}
      <section className="bg-section">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-navy">Paket och priser</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-navy">Free Preview</CardTitle>
                <p className="text-3xl font-bold text-navy">0 kr</p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted">
                <p>5 AI frågor</p>
                <p>1 konkurrent</p>
                <p>Kort sammanfattning</p>
                <p>Ingen full rapport</p>
                <Link href="/free-preview" className="block pt-4">
                  <Button variant="outline" className="w-full">
                    Få gratis preview
                  </Button>
                </Link>
              </CardContent>
            </Card>
            <Card className="border-accent shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-navy">Full Snapshot</CardTitle>
                  <Badge variant="accent">Mest valt</Badge>
                </div>
                <p className="text-3xl font-bold text-navy">
                  4 900 kr <span className="text-sm font-normal text-muted">exkl. moms</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted">
                <p>25 AI frågor, 3 konkurrenter</p>
                <p>Synlighetspoäng och konkurrentjämförelse</p>
                <p>10 prioriterade åtgärder</p>
                <p>30 dagars handlingsplan</p>
                <p>Leverans inom 48 timmar efter betalning och komplett underlag</p>
                <Link href="/full-snapshot" className="block pt-4">
                  <Button variant="accent" className="w-full">
                    Beställ full rapport
                  </Button>
                </Link>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-navy">Fix Pack</CardTitle>
                <p className="text-3xl font-bold text-navy">Offert</p>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted">
                <p>Hjälp att åtgärda rapportens viktigaste punkter</p>
                <p>Prioriterade åtgärder genomförda av oss eller partner</p>
                <Link href="/pricing" className="block pt-4">
                  <Button variant="outline" className="w-full">
                    Läs mer
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="bg-white">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-3xl font-bold tracking-tight text-navy">Vanliga frågor</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-line bg-white p-5 open:bg-section/40"
              >
                <summary className="cursor-pointer text-sm font-semibold text-navy marker:content-none">
                  {item.q}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Disclaimer */}
      <section className="bg-section">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <p className="rounded-xl border border-line bg-white p-6 text-sm leading-relaxed text-muted">
            {PUBLIC_DISCLAIMER}
          </p>
        </div>
      </section>
    </>
  );
}
