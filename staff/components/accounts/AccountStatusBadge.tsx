import { Badge } from "@/components/ui/Badge";
import { accountStatusLabel } from "@/lib/labels";
import type { AccountStatus } from "@/lib/types";

export function AccountStatusBadge({ status }: { status: AccountStatus | null }) {
  const { label, variant } = accountStatusLabel(status);
  return <Badge variant={variant}>{label}</Badge>;
}
