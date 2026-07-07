import type { Metadata } from 'next';
import { getAppSettings } from '@/lib/actions/settings';
import { SettingsForm } from '@/components/admin/settings-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Inställningar' };

export default async function SettingsPage() {
  const settings = await getAppSettings();

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-navy">Inställningar</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base text-navy">App-inställningar</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsForm
            settings={{
              ownerName: settings.ownerName,
              companyName: settings.companyName,
              contactEmail: settings.contactEmail,
              phone: settings.phone,
              website: settings.website,
              defaultReportLanguage: settings.defaultReportLanguage,
              paymentLinkFullSnapshot: settings.paymentLinkFullSnapshot,
              paymentLinkFixPack: settings.paymentLinkFixPack,
              defaultDeliveryTime: settings.defaultDeliveryTime,
              emailSignature: settings.emailSignature,
              disclaimerText: settings.disclaimerText,
              vatNote: settings.vatNote,
              logoUrl: settings.logoUrl,
              primaryColor: settings.primaryColor,
              accentColor: settings.accentColor,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
