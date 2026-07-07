'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  PACKAGE_LABELS,
  PAYMENT_STATUS_LABELS,
  WORKFLOW_STATUS_LABELS,
} from '@/lib/constants';

export function DashboardFilters({
  industries,
  cities,
}: {
  industries: string[];
  cities: string[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const setParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`/admin?${params.toString()}`);
  };

  const hasFilters = ['status', 'package', 'payment', 'industry', 'city', 'today'].some((k) =>
    searchParams.get(k)
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        className="h-9 w-auto min-w-36 text-xs"
        value={searchParams.get('status') ?? ''}
        onChange={(e) => setParam('status', e.target.value)}
      >
        <option value="">Alla statusar</option>
        {Object.entries(WORKFLOW_STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <Select
        className="h-9 w-auto min-w-32 text-xs"
        value={searchParams.get('package') ?? ''}
        onChange={(e) => setParam('package', e.target.value)}
      >
        <option value="">Alla paket</option>
        {Object.entries(PACKAGE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <Select
        className="h-9 w-auto min-w-32 text-xs"
        value={searchParams.get('payment') ?? ''}
        onChange={(e) => setParam('payment', e.target.value)}
      >
        <option value="">Alla betalstatusar</option>
        {Object.entries(PAYMENT_STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <Select
        className="h-9 w-auto min-w-32 text-xs"
        value={searchParams.get('industry') ?? ''}
        onChange={(e) => setParam('industry', e.target.value)}
      >
        <option value="">Alla branscher</option>
        {industries.map((i) => (
          <option key={i} value={i}>
            {i}
          </option>
        ))}
      </Select>
      <Select
        className="h-9 w-auto min-w-32 text-xs"
        value={searchParams.get('city') ?? ''}
        onChange={(e) => setParam('city', e.target.value)}
      >
        <option value="">Alla städer</option>
        {cities.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
      <Button
        variant={searchParams.get('today') === '1' ? 'default' : 'outline'}
        size="sm"
        onClick={() => setParam('today', searchParams.get('today') === '1' ? '' : '1')}
      >
        Skapade idag
      </Button>
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => router.push('/admin')}>
          Rensa filter
        </Button>
      )}
    </div>
  );
}
