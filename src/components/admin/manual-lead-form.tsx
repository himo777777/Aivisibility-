'use client';

import { useActionState } from 'react';
import { createManualLead } from '@/lib/actions/leads';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { LEAD_SOURCE_TYPES, PACKAGE_LABELS } from '@/lib/constants';
import type { ActionResult } from '@/lib/actions/types';

export function ManualLeadForm() {
  const [state, formAction, isPending] = useActionState<ActionResult | null, FormData>(
    createManualLead,
    null
  );

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="companyName">Företagsnamn *</Label>
          <Input id="companyName" name="companyName" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="websiteUrl">Hemsida *</Label>
          <Input id="websiteUrl" name="websiteUrl" placeholder="www.foretag.se" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="industry">Bransch *</Label>
          <Input id="industry" name="industry" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="city">Stad *</Label>
          <Input id="city" name="city" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="country">Land</Label>
          <Input id="country" name="country" defaultValue="Sverige" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contactEmail">Kontakt-e-post *</Label>
          <Input id="contactEmail" name="contactEmail" type="email" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contactName">Kontaktperson</Label>
          <Input id="contactName" name="contactName" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Telefon</Label>
          <Input id="phone" name="phone" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="packageType">Paket</Label>
          <Select id="packageType" name="packageType" defaultValue="free_preview">
            {Object.entries(PACKAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sourceType">Leadkälla</Label>
          <Select id="sourceType" name="sourceType" defaultValue="manual">
            {LEAD_SOURCE_TYPES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sourceUrl">Käll-URL</Label>
          <Input id="sourceUrl" name="sourceUrl" placeholder="https://…" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="leadQualityScore">Lead-kvalitet (1–5)</Label>
          <Select id="leadQualityScore" name="leadQualityScore" defaultValue="3">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notes">Interna noteringar</Label>
        <Textarea id="notes" name="notes" rows={3} />
      </div>

      {state && !state.ok && (
        <p className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{state.error}</p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? 'Skapar…' : 'Skapa lead'}
      </Button>
    </form>
  );
}
