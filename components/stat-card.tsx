import type { LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

export function StatCard({
  icon: Icon,
  label,
  color,
  children,
}: {
  icon: LucideIcon;
  label: string;
  color: string;
  children: ReactNode;
}) {
  return (
    <Card className="@container" style={{ "--stat": color } as CSSProperties}>
      <CardContent className="flex items-start gap-4 @max-3xs:flex-col @max-3xs:gap-2">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[color-mix(in_oklch,var(--stat),transparent_85%)] text-[var(--stat)] @max-3xs:size-9">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-sm text-muted-foreground @max-3xs:text-xs">{label}</p>
          <div className="font-heading text-2xl font-bold tabular-nums @max-3xs:text-xl">{children}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export function Cifra({ label, valor, color }: { label: string; valor: number; color: string }) {
  return (
    <div
      style={{ "--cifra": color } as CSSProperties}
      className="rounded-xl bg-[color-mix(in_oklch,var(--cifra),transparent_88%)] p-3"
    >
      <p className="font-heading text-2xl font-bold tabular-nums text-[color-mix(in_oklch,var(--cifra),var(--foreground)_30%)]">
        {valor}
      </p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
