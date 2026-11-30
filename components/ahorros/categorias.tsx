import {
  Building2,
  Car,
  Droplets,
  Flame,
  Fuel,
  Home,
  Lightbulb,
  Package,
  Sparkles,
  UtensilsCrossed,
  Wifi,
  type LucideIcon,
} from "lucide-react";

import { CATEGORIAS_GASTO, type CategoriaGasto } from "@/lib/ahorros";

export type CategoriaMeta = {
  key: CategoriaGasto;
  label: string;
  icon: LucideIcon;
  color: string;
};

const ESTILO: Record<CategoriaGasto, { icon: LucideIcon; color: string }> = {
  comida: { icon: UtensilsCrossed, color: "oklch(0.68 0.18 45)" },
  luz: { icon: Lightbulb, color: "oklch(0.78 0.16 85)" },
  agua: { icon: Droplets, color: "oklch(0.66 0.14 230)" },
  gas: { icon: Flame, color: "oklch(0.64 0.21 25)" },
  coche: { icon: Car, color: "oklch(0.55 0.15 260)" },
  gasolina: { icon: Fuel, color: "oklch(0.6 0.13 300)" },
  internet: { icon: Wifi, color: "oklch(0.7 0.13 195)" },
  hipoteca: { icon: Home, color: "oklch(0.58 0.2 285)" },
  comunidad: { icon: Building2, color: "oklch(0.62 0.08 250)" },
  especiales: { icon: Sparkles, color: "oklch(0.66 0.2 350)" },
  otros: { icon: Package, color: "oklch(0.6 0.04 280)" },
};

export const CATEGORIAS: CategoriaMeta[] = CATEGORIAS_GASTO.map((c) => ({
  key: c.key,
  label: c.label,
  ...ESTILO[c.key],
}));

// "always": en es-ES los numeros de 4 cifras no llevan separador de miles por defecto.
const formato = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});
const formatoCorto = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  useGrouping: "always",
});
const formatoNumero = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: "always",
});

export function euros(valor: number): string {
  return formato.format(valor);
}

export function importe(valor: number): string {
  return formatoNumero.format(valor);
}

export function eurosCortos(valor: number): string {
  return formatoCorto.format(valor);
}

export function tonoAhorro(valor: number): string {
  if (valor > 0) return "text-success";
  if (valor < 0) return "text-destructive";
  return "text-muted-foreground";
}
