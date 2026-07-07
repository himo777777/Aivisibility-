'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateAppSettings } from '@/lib/actions/settings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';

type Settings = {
  ownerName: string;
  companyName: string;
  contactEmail: string;
  phone: string;
  website: string;
  defaultReportLanguage: string;
  paymentLinkFullSnapshot: string;
  paymentLinkFixPack: string;
  defaultDeliveryTime: string;
  emailSignature: string;
  disclaimerText: string;
  vatNote: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
};

export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = (formData: FormData) => {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const result = await updateAppSettings(formData);
      if (!result.ok) setError(result.error ?? 'Kunde inte spara.');
      else setMessage('Inställningarna sparade.');
      router.refresh();
    });
  };

  return (
    <form action={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Ditt namn</Label>
          <Input name="ownerName" defaultValue={settings.ownerName} placeholder="Används i mailutkast" />
        </div>
        <div className="space-y-1.5">
          <Label>Företagsnamn</Label>
          <Input name="companyName" defaultValue={settings.companyName} />
        </div>
        <div className="space-y-1.5">
          <Label>Kontakt-e-post</Label>
          <Input name="contactEmail" type="email" defaultValue={settings.contactEmail} />
        </div>
        <div className="space-y-1.5">
          <Label>Telefon</Label>
          <Input name="phone" defaultValue={settings.phone} />
        </div>
        <div className="space-y-1.5">
          <Label>Webbplats</Label>
          <Input name="website" defaultValue={settings.website} />
        </div>
        <div className="space-y-1.5">
          <Label>Standard rapportspråk</Label>
          <Select name="defaultReportLanguage" defaultValue={settings.defaultReportLanguage}>
            <option value="Swedish">Svenska</option>
            <option value="English">Engelska</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Betalningslänk Full Snapshot</Label>
          <Input
            name="paymentLinkFullSnapshot"
            defaultValue={settings.paymentLinkFullSnapshot}
            placeholder="https://buy.stripe.com/… (lämna tomt för manuell betalning)"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Betalningslänk Fix Pack</Label>
          <Input name="paymentLinkFixPack" defaultValue={settings.paymentLinkFixPack} />
        </div>
        <div className="space-y-1.5">
          <Label>Standard leveranstid</Label>
          <Input name="defaultDeliveryTime" defaultValue={settings.defaultDeliveryTime} />
        </div>
        <div className="space-y-1.5">
          <Label>Moms-notering</Label>
          <Input name="vatNote" defaultValue={settings.vatNote} />
        </div>
        <div className="space-y-1.5">
          <Label>Logotyp-URL</Label>
          <Input name="logoUrl" defaultValue={settings.logoUrl} />
        </div>
        <div className="space-y-1.5">
          <Label>Primärfärg</Label>
          <Input name="primaryColor" defaultValue={settings.primaryColor} />
        </div>
        <div className="space-y-1.5">
          <Label>Accentfärg</Label>
          <Input name="accentColor" defaultValue={settings.accentColor} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>E-postsignatur</Label>
        <Textarea name="emailSignature" rows={3} defaultValue={settings.emailSignature} placeholder={'Vänliga hälsningar,\nDitt namn'} />
      </div>
      <div className="space-y-1.5">
        <Label>Disclaimer-text</Label>
        <Textarea name="disclaimerText" rows={3} defaultValue={settings.disclaimerText} />
      </div>

      {error && <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{error}</p>}
      {message && <p className="rounded-lg bg-accent/10 p-3 text-sm text-accent-dark">{message}</p>}

      <Button type="submit" disabled={isPending}>
        {isPending ? 'Sparar…' : 'Spara inställningar'}
      </Button>
    </form>
  );
}
