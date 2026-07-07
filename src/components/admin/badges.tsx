import { Badge } from '@/components/ui/badge';
import {
  PACKAGE_LABELS,
  PAYMENT_STATUS_LABELS,
  WORKFLOW_STATUS_LABELS,
  REPORT_STATUS_LABELS,
  EMAIL_STATUS_LABELS,
  type PackageType,
  type PaymentStatus,
  type WorkflowStatus,
  type ReportStatus,
} from '@/lib/constants';

export function WorkflowBadge({ status }: { status: string }) {
  const label = WORKFLOW_STATUS_LABELS[status as WorkflowStatus] ?? status;
  const variant =
    status === 'delivered' || status === 'paid'
      ? 'accent'
      : status === 'waiting_for_payment' || status === 'qa_review'
        ? 'warning'
        : status === 'closed'
          ? 'muted'
          : 'default';
  return <Badge variant={variant}>{label}</Badge>;
}

export function PaymentBadge({ status }: { status: string }) {
  const label = PAYMENT_STATUS_LABELS[status as PaymentStatus] ?? status;
  const variant =
    status === 'paid' ? 'accent' : status === 'pending' ? 'warning' : status === 'refunded' ? 'danger' : 'muted';
  return <Badge variant={variant}>{label}</Badge>;
}

export function PackageBadge({ type }: { type: string }) {
  return <Badge variant="outline">{PACKAGE_LABELS[type as PackageType] ?? type}</Badge>;
}

export function ReportStatusBadge({ status }: { status: string }) {
  const label = REPORT_STATUS_LABELS[status as ReportStatus] ?? status;
  const variant =
    status === 'approved' || status === 'delivered'
      ? 'accent'
      : status === 'qa_needed'
        ? 'warning'
        : 'muted';
  return <Badge variant={variant}>{label}</Badge>;
}

export function EmailStatusBadge({ status }: { status: string }) {
  const label = EMAIL_STATUS_LABELS[status as keyof typeof EMAIL_STATUS_LABELS] ?? status;
  const variant =
    status === 'sent' ? 'accent' : status === 'approved' ? 'default' : status === 'cancelled' ? 'muted' : 'warning';
  return <Badge variant={variant}>{label}</Badge>;
}

export function DemoBadge({ isDemo }: { isDemo: boolean }) {
  if (!isDemo) return null;
  return <Badge variant="warning">DEMO</Badge>;
}
