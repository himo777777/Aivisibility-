'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { updateBusiness } from '@/lib/actions/leads';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { PACKAGE_LABELS } from '@/lib/constants';

type BusinessFields = {
  id: string;
  companyName: string;
  websiteUrl: string;
  industry: string;
  city: string;
  country: string;
  contactName: string;
  contactEmail: string;
  phone: string | null;
  mainServices: string | null;
  targetCustomerType: string | null;
  preferredReportLanguage: string;
  packageType: string;
};

export function BusinessEditForm({ business }: { business: BusinessFields }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!editing) {
    return (
      <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
        Redigera företagsuppgifter
      </Button>
    );
  }

  const submit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const result = await updateBusiness(business.id, formData);
      if (!result.ok) setError(result.error ?? 'Kunde inte spara.');
      else setEditing(false);
      router.refresh();
    });
  };

  return (
    <form action={submit} className="mt-4 space-y-4 rounded-lg border border-line bg-section/40 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Företagsnamn</Label>
          <Input name="companyName" defaultValue={business.companyName} required />
        </div>
        <div className="space-y-1.5">
          <Label>Hemsida</Label>
          <Input name="websiteUrl" defaultValue={business.websiteUrl} required />
        </div>
        <div className="space-y-1.5">
          <Label>Bransch</Label>
          <Input name="industry" defaultValue={business.industry} required />
        </div>
        <div className="space-y-1.5">
          <Label>Stad</Label>
          <Input name="city" defaultValue={business.city} required />
        </div>
        <div className="space-y-1.5">
          <Label>Land</Label>
          <Input name="country" defaultValue={business.country} />
        </div>
        <div className="space-y-1.5">
          <Label>Kontaktperson</Label>
          <Input name="contactName" defaultValue={business.contactName} />
        </div>
        <div className="space-y-1.5">
          <Label>E-post</Label>
          <Input name="contactEmail" type="email" defaultValue={business.contactEmail} required />
        </div>
        <div className="space-y-1.5">
          <Label>Telefon</Label>
          <Input name="phone" defaultValue={business.phone ?? ''} />
        </div>
        <div className="space-y-1.5">
          <Label>Målgrupp</Label>
          <Input name="targetCustomerType" defaultValue={business.targetCustomerType ?? ''} />
        </div>
        <div className="space-y-1.5">
          <Label>Rapportspråk</Label>
          <Select name="preferredReportLanguage" defaultValue={business.preferredReportLanguage}>
            <option value="Swedish">Svenska</option>
            <option value="English">Engelska</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Paket</Label>
          <Select name="packageType" defaultValue={business.packageType}>
            {Object.entries(PACKAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Huvudtjänster</Label>
        <Textarea name="mainServices" rows={2} defaultValue={business.mainServices ?? ''} />
      </div>
      {error && <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? 'Sparar…' : 'Spara'}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
          Avbryt
        </Button>
      </div>
    </form>
  );
}
