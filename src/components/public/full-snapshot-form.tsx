'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { submitFullSnapshot } from '@/lib/actions/leads';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

const formSchema = z.object({
  companyName: z.string().trim().min(1, 'Företagsnamn krävs'),
  websiteUrl: z.string().trim().min(1, 'Webbadress krävs'),
  industry: z.string().trim().min(1, 'Bransch krävs'),
  city: z.string().trim().min(1, 'Stad krävs'),
  country: z.string().trim().min(1, 'Land krävs'),
  contactName: z.string().trim().min(1, 'Kontaktperson krävs'),
  contactEmail: z.string().trim().email('Ogiltig e-postadress'),
  phone: z.string().trim().optional(),
  mainServices: z.string().trim().min(1, 'Beskriv era huvudtjänster'),
  targetCustomerType: z.string().trim().optional(),
  competitor1Name: z.string().trim().min(1, 'Minst en konkurrent krävs'),
  competitor1Website: z.string().trim().optional(),
  competitor2Name: z.string().trim().optional(),
  competitor2Website: z.string().trim().optional(),
  competitor3Name: z.string().trim().optional(),
  competitor3Website: z.string().trim().optional(),
  preferredReportLanguage: z.enum(['Swedish', 'English']),
  specialNotes: z.string().trim().optional(),
  consent: z.boolean().refine((v) => v, 'Du måste godkänna att vi kontaktar dig.'),
  disclaimerAccepted: z
    .boolean()
    .refine((v) => v, 'Du måste bekräfta att analysen inte innebär någon rankinggaranti.'),
});

type FormValues = z.infer<typeof formSchema>;

function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function FullSnapshotForm() {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      country: 'Sverige',
      preferredReportLanguage: 'Swedish',
      consent: false,
      disclaimerAccepted: false,
    },
  });

  const onSubmit = (data: FormValues) => {
    setServerError(null);
    const fd = new FormData();
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === 'boolean') {
        if (value) fd.set(key, 'on');
      } else if (value !== undefined) {
        fd.set(key, value);
      }
    }
    startTransition(async () => {
      const result = await submitFullSnapshot(null, fd);
      if (result && !result.ok) setServerError(result.error ?? 'Något gick fel.');
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-navy">Företagsuppgifter</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Företagsnamn" error={errors.companyName?.message}>
            <Input {...register('companyName')} />
          </Field>
          <Field label="Hemsida" error={errors.websiteUrl?.message}>
            <Input {...register('websiteUrl')} placeholder="www.dittforetag.se" />
          </Field>
          <Field label="Bransch" error={errors.industry?.message}>
            <Input {...register('industry')} placeholder="Ex. Byggfirma" />
          </Field>
          <Field label="Stad" error={errors.city?.message}>
            <Input {...register('city')} />
          </Field>
          <Field label="Land" error={errors.country?.message}>
            <Input {...register('country')} />
          </Field>
          <Field label="Telefon (valfritt)" error={errors.phone?.message}>
            <Input {...register('phone')} />
          </Field>
          <Field label="Kontaktperson" error={errors.contactName?.message}>
            <Input {...register('contactName')} />
          </Field>
          <Field label="E-post" error={errors.contactEmail?.message}>
            <Input type="email" {...register('contactEmail')} />
          </Field>
        </div>
        <Field
          label="Huvudtjänster"
          error={errors.mainServices?.message}
          hint="Separera med kommatecken, t.ex. Tandimplantat, Tandblekning, Akuttandvård"
        >
          <Textarea {...register('mainServices')} rows={2} />
        </Field>
        <Field label="Målgrupp (valfritt)" error={errors.targetCustomerType?.message}>
          <Input
            {...register('targetCustomerType')}
            placeholder="Ex. Privatpersoner 30–60 år, småföretag"
          />
        </Field>
      </section>

      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-navy">Konkurrenter (upp till 3)</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Konkurrent 1" error={errors.competitor1Name?.message}>
            <Input {...register('competitor1Name')} />
          </Field>
          <Field label="Hemsida konkurrent 1" error={errors.competitor1Website?.message}>
            <Input {...register('competitor1Website')} />
          </Field>
          <Field label="Konkurrent 2 (valfritt)" error={errors.competitor2Name?.message}>
            <Input {...register('competitor2Name')} />
          </Field>
          <Field label="Hemsida konkurrent 2" error={errors.competitor2Website?.message}>
            <Input {...register('competitor2Website')} />
          </Field>
          <Field label="Konkurrent 3 (valfritt)" error={errors.competitor3Name?.message}>
            <Input {...register('competitor3Name')} />
          </Field>
          <Field label="Hemsida konkurrent 3" error={errors.competitor3Website?.message}>
            <Input {...register('competitor3Website')} />
          </Field>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-lg font-semibold text-navy">Rapport</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Rapportspråk" error={errors.preferredReportLanguage?.message}>
            <Select {...register('preferredReportLanguage')}>
              <option value="Swedish">Svenska</option>
              <option value="English">Engelska</option>
            </Select>
          </Field>
        </div>
        <Field label="Övriga noteringar (valfritt)" error={errors.specialNotes?.message}>
          <Textarea
            {...register('specialNotes')}
            rows={3}
            placeholder="Något vi bör känna till inför analysen?"
          />
        </Field>
      </section>

      <section className="space-y-3">
        <label className="flex items-start gap-3 rounded-lg border border-line bg-section/50 p-4">
          <Checkbox {...register('consent')} className="mt-0.5" />
          <span className="text-sm text-muted">
            Jag godkänner att ni kontaktar mig angående beställningen och sparar uppgifterna ovan
            för det ändamålet.
          </span>
        </label>
        {errors.consent && <p className="text-xs text-danger">{errors.consent.message}</p>}

        <label className="flex items-start gap-3 rounded-lg border border-line bg-section/50 p-4">
          <Checkbox {...register('disclaimerAccepted')} className="mt-0.5" />
          <span className="text-sm text-muted">
            Jag förstår att detta är en marknadsförings- och synlighetsanalys som inte garanterar
            ranking, trafik, leads, försäljning eller placering i något AI-system.
          </span>
        </label>
        {errors.disclaimerAccepted && (
          <p className="text-xs text-danger">{errors.disclaimerAccepted.message}</p>
        )}
      </section>

      {serverError && (
        <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{serverError}</p>
      )}

      <Button type="submit" variant="accent" size="lg" disabled={isPending} className="w-full sm:w-auto">
        {isPending ? 'Skickar…' : 'Beställ Full Snapshot – 4 900 kr exkl. moms'}
      </Button>
    </form>
  );
}
