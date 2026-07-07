import type { Metadata } from 'next';
import { ManualLeadForm } from '@/components/admin/manual-lead-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LEAD_QUALITY_GUIDE } from '@/lib/constants';

export const metadata: Metadata = { title: 'Nytt lead' };

export default function NewLeadPage() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-navy">Skapa lead manuellt</CardTitle>
          </CardHeader>
          <CardContent>
            <ManualLeadForm />
          </CardContent>
        </Card>
      </div>
      <div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-navy">Lead-kvalitet: guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {([5, 4, 3, 2, 1] as const).map((score) => (
              <div key={score} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                  {score}
                </span>
                <p className="text-xs leading-relaxed text-muted">{LEAD_QUALITY_GUIDE[score]}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
