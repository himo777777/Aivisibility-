'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { submitFreePreview } from '@/lib/actions/leads';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

// Client-side mirror of freePreviewSchema (keeps raw string inputs simple)
const formSchema = z.object({
  companyName: z.string().trim().min(1, 'Företagsnamn krävs'),
  websiteUrl: z.string().trim().min(1, 'Webbadress krävs'),
  industry: z.string().trim().min(1, 'Bransch krävs'),
  city: z.string().trim().min(1, 'Stad krävs'),
  country: z.string().trim().min(1, 'Land krävs'),
  contactName: z.string().trim().min(1, 'Kontaktperson krävs'),
  contactEmail: z.string().trim().email('Ogiltig e-postadress'),
  mainService: z.string().trim().optional(),
  competitorName: z.string().trim().optional(),
  competitorWebsite: z.string().trim().optional(),
  consent: z.boolean().refine((v) => v, 'Du måste godkänna att vi kontaktar dig.'),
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

export function FreePreviewForm() {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { country: 'Sverige', consent: false },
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
      const result = await submitFreePreview(null, fd);
      if (result && !result.ok) setServerError(result.error ?? 'Något gick fel.');
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Företagsnamn" error={errors.companyName?.message}>
          <Input {...register('companyName')} placeholder="Ex. Malmö Dental Studio" />
        </Field>
        <Field label="Hemsida" error={errors.websiteUrl?.message}>
          <Input {...register('websiteUrl')} placeholder="www.dittforetag.se" />
        </Field>
        <Field label="Bransch" error={errors.industry?.message}>
          <Input {...register('industry')} placeholder="Ex. Tandläkare" />
        </Field>
        <Field label="Stad" error={errors.city?.message}>
          <Input {...register('city')} placeholder="Ex. Malmö" />
        </Field>
        <Field label="Land" error={errors.country?.message}>
          <Input {...register('country')} />
        </Field>
        <Field label="Viktigaste tjänsten" error={errors.mainService?.message}>
          <Input {...register('mainService')} placeholder="Ex. Tandimplantat" />
        </Field>
        <Field label="Kontaktperson" error={errors.contactName?.message}>
          <Input {...register('contactName')} placeholder="För- och efternamn" />
        </Field>
        <Field label="E-post" error={errors.contactEmail?.message}>
          <Input type="email" {...register('contactEmail')} placeholder="namn@foretag.se" />
        </Field>
        <Field
          label="Konkurrent (valfritt)"
          error={errors.competitorName?.message}
          hint="Den konkurrent ni oftast jämförs med."
        >
          <Input {...register('competitorName')} placeholder="Konkurrentens namn" />
        </Field>
        <Field label="Konkurrentens hemsida (valfritt)" error={errors.competitorWebsite?.message}>
          <Input {...register('competitorWebsite')} placeholder="www.konkurrent.se" />
        </Field>
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-line bg-section/50 p-4">
        <Checkbox {...register('consent')} className="mt-0.5" />
        <span className="text-sm text-muted">
          Jag godkänner att ni kontaktar mig angående min preview och sparar uppgifterna ovan för
          det ändamålet.
        </span>
      </label>
      {errors.consent && <p className="text-xs text-danger">{errors.consent.message}</p>}

      {serverError && (
        <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{serverError}</p>
      )}

      <Button type="submit" variant="accent" size="lg" disabled={isPending} className="w-full sm:w-auto">
        {isPending ? 'Skickar…' : 'Skicka förfrågan'}
      </Button>
    </form>
  );
}
