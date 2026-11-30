"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarRange,
  Dumbbell,
  FileUp,
  Home,
  Lightbulb,
  LineChart,
  LogOut,
  Moon,
  PiggyBank,
  Sun,
  Target,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useTransition, type CSSProperties, type ReactNode } from "react";
import { toast } from "sonner";

import { logoutAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { reportarErrorCliente } from "@/lib/reportar-error-cliente";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

type Seccion = {
  key: "foco" | "hucha" | "forja";
  label: string;
  descripcion: string;
  href: string;
  icon: LucideIcon;
  /** Color del icono cuando la seccion no esta activa. */
  color: string;
  items: NavItem[];
  pronto?: boolean;
};

const SECCIONES: Seccion[] = [
  {
    key: "foco",
    label: "Foco",
    descripcion: "Trabajo y hábitos",
    href: "/",
    icon: Target,
    color: "oklch(0.6 0.22 285)",
    items: [
      { href: "/", label: "Inicio", icon: Home, exact: true },
      { href: "/estadisticas", label: "Estadísticas", icon: BarChart3 },
      { href: "/sugerencias", label: "Sugerencias", icon: Lightbulb },
      { href: "/importar-exportar", label: "Importar/Exportar", icon: FileUp },
    ],
  },
  {
    key: "hucha",
    label: "Hucha",
    descripcion: "Ahorros",
    href: "/ahorros",
    icon: PiggyBank,
    color: "oklch(0.65 0.15 165)",
    items: [
      { href: "/ahorros", label: "Meses", icon: CalendarRange, exact: true },
      { href: "/ahorros/estadisticas", label: "Análisis", icon: LineChart },
      { href: "/ahorros/importar-exportar", label: "Importar/Exportar", icon: FileUp },
    ],
  },
  {
    key: "forja",
    label: "Forja",
    descripcion: "Gimnasio",
    href: "/gym",
    icon: Dumbbell,
    color: "oklch(0.68 0.19 40)",
    items: [],
    pronto: true,
  },
];

function seccionDe(pathname: string): Seccion {
  if (pathname.startsWith("/ahorros")) return SECCIONES[1];
  if (pathname.startsWith("/gym")) return SECCIONES[2];
  return SECCIONES[0];
}

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="bg-brand-gradient grid size-9 place-items-center rounded-xl text-white shadow-[0_8px_20px_-8px_var(--brand)] transition-[background-image]">
        <Zap className="size-5" fill="currentColor" />
      </span>
      <span className="font-heading text-lg font-bold tracking-tight max-sm:hidden">
        M<span className="text-brand-gradient">perform</span>
      </span>
    </Link>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Cambiar tema"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun className="size-4 dark:hidden" />
      <Moon className="hidden size-4 dark:block" />
    </Button>
  );
}

function SelectorSeccion({ actual, className }: { actual: Seccion; className?: string }) {
  return (
    <nav
      aria-label="Secciones"
      className={cn(
        "grid grid-cols-3 gap-1 rounded-2xl border border-border/60 bg-card/60 p-1 shadow-sm backdrop-blur",
        className,
      )}
    >
      {SECCIONES.map((seccion) => {
        const Icon = seccion.icon;
        const activa = seccion.key === actual.key;
        return (
          <Link
            key={seccion.key}
            href={seccion.href}
            aria-current={activa ? "page" : undefined}
            style={{ "--sec": seccion.color } as CSSProperties}
            className={cn(
              "group flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-1.5 py-1.5 transition-all sm:justify-start sm:gap-2 sm:px-3",
              activa
                ? "bg-brand-gradient text-white shadow-[0_6px_16px_-8px_var(--brand)]"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <span
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-lg transition-colors sm:size-7",
                activa ? "bg-white/20" : "bg-[color-mix(in_oklch,var(--sec)_14%,transparent)] text-[var(--sec)]",
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="flex items-center gap-1.5 text-xs font-semibold sm:text-sm">
                {seccion.label}
                {seccion.pronto ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[9px] font-semibold uppercase tracking-wide max-sm:hidden",
                      activa ? "bg-white/25" : "bg-muted text-muted-foreground",
                    )}
                  >
                    Pronto
                  </span>
                ) : null}
              </span>
              <span className={cn("text-[11px] max-sm:hidden", activa ? "text-white/80" : "text-muted-foreground")}>
                {seccion.descripcion}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const showProtectedNav = pathname !== "/login";
  const seccion = seccionDe(pathname);
  const items = seccion.items;

  // Los popovers y menus se pintan en <body>, fuera del contenedor con el acento.
  useEffect(() => {
    document.documentElement.dataset.seccion = seccion.key;
  }, [seccion.key]);

  const onLogout = () => {
    startTransition(async () => {
      try {
        await logoutAction();
        router.replace("/login");
        router.refresh();
      } catch (error) {
        reportarErrorCliente("accion.logout", error);
        toast.error("No se pudo cerrar sesión");
      }
    });
  };

  return (
    <div data-seccion={seccion.key} className="app-backdrop flex min-h-full flex-1 flex-col">
      {showProtectedNav ? (
        <>
          <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
            <div className="container mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 md:px-6">
              <Logo />
              <SelectorSeccion actual={seccion} className="min-w-0 flex-1 sm:max-w-md" />
              <div className="flex items-center gap-1">
                <ThemeToggle />
                <Button variant="outline" size="sm" onClick={onLogout} disabled={pending} aria-label="Cerrar sesión">
                  <LogOut className="size-4" />
                  <span className="hidden lg:inline">{pending ? "Saliendo..." : "Cerrar sesión"}</span>
                </Button>
              </div>
            </div>

            {items.length > 0 ? (
              <div className="container mx-auto hidden max-w-7xl px-4 pb-3 md:block md:px-6">
                <nav className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/60 p-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(pathname, item);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-all",
                          active
                            ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                        )}
                      >
                        <Icon className="size-4" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ) : null}
          </header>

          {items.length > 0 ? (
            <nav className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-border/60 bg-background/80 pb-[max(env(safe-area-inset-bottom),0px)] shadow-lg backdrop-blur-xl md:hidden">
              <div className="grid p-1" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium transition-colors",
                        active ? "bg-brand-gradient text-white" : "text-muted-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </nav>
          ) : null}
        </>
      ) : null}

      <div className={cn("flex-1", showProtectedNav && items.length > 0 && "pb-24 md:pb-0")}>{children}</div>
      <Toaster />
    </div>
  );
}
