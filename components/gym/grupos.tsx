import Image from "next/image";
import { Dumbbell, HeartPulse, Timer, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

import { nombreGrupo, type Ejercicio, type Medida } from "@/lib/gym";
import { cn } from "@/lib/utils";

const COLOR_GRUPO: Record<string, string> = {
  pecho: "oklch(0.64 0.2 25)",
  espalda: "oklch(0.6 0.17 250)",
  hombros: "oklch(0.7 0.17 55)",
  trapecio: "oklch(0.66 0.13 80)",
  biceps: "oklch(0.6 0.2 300)",
  triceps: "oklch(0.65 0.2 340)",
  antebrazos: "oklch(0.64 0.12 110)",
  cuadriceps: "oklch(0.64 0.16 150)",
  isquiotibiales: "oklch(0.64 0.12 180)",
  gluteos: "oklch(0.64 0.19 0)",
  aductores: "oklch(0.66 0.12 205)",
  gemelos: "oklch(0.64 0.14 130)",
  core: "oklch(0.75 0.15 90)",
  lumbar: "oklch(0.6 0.13 40)",
  funcional: "oklch(0.58 0.18 275)",
  cardio: "oklch(0.62 0.21 15)",
};

export function colorGrupo(grupo: string | undefined): string {
  return (grupo && COLOR_GRUPO[grupo]) || "oklch(0.6 0.05 280)";
}

export const ICONO_MEDIDA: Record<Medida, LucideIcon> = {
  fuerza: Dumbbell,
  tiempo: Timer,
  cardio: HeartPulse,
};

export function GrupoBadge({ grupo, secundario, className }: { grupo: string; secundario?: boolean; className?: string }) {
  return (
    <span
      style={{ "--g": colorGrupo(grupo) } as CSSProperties}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        secundario
          ? "border border-[color-mix(in_oklch,var(--g),transparent_60%)] text-[color-mix(in_oklch,var(--g),var(--foreground)_25%)]"
          : "bg-[color-mix(in_oklch,var(--g),transparent_82%)] text-[color-mix(in_oklch,var(--g),var(--foreground)_25%)]",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-[var(--g)]" />
      {nombreGrupo(grupo)}
    </span>
  );
}

export function GruposBadges({ grupos, max = 3 }: { grupos: string[]; max?: number }) {
  return (
    <span className="flex flex-wrap gap-1">
      {grupos.slice(0, max).map((g, i) => (
        <GrupoBadge key={g} grupo={g} secundario={i > 0} />
      ))}
    </span>
  );
}

const TAMANOS = { sm: "size-9 rounded-lg", md: "size-12 rounded-xl", lg: "size-20 rounded-2xl", xl: "size-40 rounded-2xl" };
const PIXELES = { sm: 36, md: 48, lg: 80, xl: 160 };

/** Imagen del ejercicio o, si no tiene, un cuadro con el color de su grupo principal. */
export function EjercicioThumb({
  ejercicio,
  size = "md",
  src,
}: {
  ejercicio: Pick<Ejercicio, "nombre" | "grupos" | "medida" | "imagenUrl">;
  size?: keyof typeof TAMANOS;
  src?: string | null;
}) {
  const url = src === undefined ? ejercicio.imagenUrl : src;
  const Icon = ICONO_MEDIDA[ejercicio.medida];
  if (url) {
    return (
      <Image
        src={url}
        alt={ejercicio.nombre}
        width={PIXELES[size]}
        height={PIXELES[size]}
        unoptimized
        className={cn("shrink-0 bg-muted object-cover", TAMANOS[size])}
      />
    );
  }
  return (
    <span
      style={{ "--g": colorGrupo(ejercicio.grupos[0]) } as CSSProperties}
      className={cn(
        "grid shrink-0 place-items-center bg-[color-mix(in_oklch,var(--g),transparent_82%)] text-[var(--g)]",
        TAMANOS[size],
      )}
    >
      <Icon className={size === "xl" ? "size-12" : size === "lg" ? "size-8" : "size-[45%]"} />
    </span>
  );
}
