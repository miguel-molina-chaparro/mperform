"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { ArrowLeft, Check, Plus, Search } from "lucide-react";

import { EjercicioForm } from "@/components/gym/ejercicio-form";
import { EjercicioThumb, GruposBadges, colorGrupo } from "@/components/gym/grupos";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { GRUPOS_MUSCULARES, buscarEjercicios, diasEntre, normalizar, type Ejercicio, type Sesion } from "@/lib/gym";
import { cn } from "@/lib/utils";

const MAX_RESULTADOS = 60;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  catalogo: Ejercicio[];
  sesiones: Sesion[];
  hoy: string;
  yaAnadidos: string[];
  onElegir: (ejercicio: Ejercicio) => void;
  onCreado: (ejercicio: Ejercicio) => void;
};

function haceDias(dias: number): string {
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  return `hace ${dias} días`;
}

export function BuscadorEjercicios({ open, onOpenChange, catalogo, sesiones, hoy, yaAnadidos, onElegir, onCreado }: Props) {
  const [consulta, setConsulta] = useState("");
  const [grupo, setGrupo] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);

  const uso = useMemo(() => {
    const m = new Map<string, { veces: number; ultima: string }>();
    for (const s of sesiones) {
      for (const e of s.ejercicios) {
        const actual = m.get(e.ejercicioId);
        m.set(e.ejercicioId, {
          veces: (actual?.veces ?? 0) + 1,
          ultima: actual && actual.ultima > s.fecha ? actual.ultima : s.fecha,
        });
      }
    }
    return m;
  }, [sesiones]);

  const resultados = useMemo(() => {
    const encontrados = buscarEjercicios(catalogo, consulta, grupo);
    if (consulta.trim()) return encontrados;
    // Sin texto, primero los que mas usas.
    return [...encontrados].sort((a, b) => (uso.get(b.id)?.veces ?? 0) - (uso.get(a.id)?.veces ?? 0));
  }, [catalogo, consulta, grupo, uso]);

  const coincidenciaExacta = catalogo.some((e) => normalizar(e.nombre) === normalizar(consulta));

  const cerrar = (abierto: boolean) => {
    onOpenChange(abierto);
    if (!abierto) {
      setConsulta("");
      setCreando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={cerrar}>
      <DialogContent className="flex max-h-[min(720px,calc(100dvh-2rem))] flex-col gap-3 sm:max-w-2xl">
        {creando ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Button variant="ghost" size="icon-sm" onClick={() => setCreando(false)} aria-label="Volver al buscador">
                  <ArrowLeft className="size-4" />
                </Button>
                Nuevo ejercicio
              </DialogTitle>
              <DialogDescription>Se guarda en tu catálogo para usarlo cualquier otro día.</DialogDescription>
            </DialogHeader>
            <div className="overflow-y-auto pr-1">
              <EjercicioForm
                nombreInicial={consulta.trim()}
                grupoInicial={grupo}
                onCancelar={() => setCreando(false)}
                onGuardado={(ejercicio) => {
                  onCreado(ejercicio);
                  cerrar(false);
                }}
              />
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Añadir ejercicio</DialogTitle>
              <DialogDescription>Busca en tu catálogo de {catalogo.length} ejercicios.</DialogDescription>
            </DialogHeader>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                className="h-10 pl-9"
                placeholder="Press banca, sentadilla, curl…"
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && resultados[0]) {
                    e.preventDefault();
                    onElegir(resultados[0]);
                    cerrar(false);
                  }
                }}
              />
            </div>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
              <button
                type="button"
                onClick={() => setGrupo(null)}
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium",
                  grupo === null ? "border-primary/40 bg-primary/12 text-primary" : "text-muted-foreground",
                )}
              >
                Todos
              </button>
              {GRUPOS_MUSCULARES.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setGrupo(grupo === g.key ? null : g.key)}
                  style={{ "--g": colorGrupo(g.key) } as CSSProperties}
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors",
                    grupo === g.key
                      ? "border-transparent bg-[var(--g)] text-white"
                      : "text-muted-foreground hover:border-[color-mix(in_oklch,var(--g),transparent_50%)]",
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <ul className="-mx-1 min-h-40 flex-1 space-y-1 overflow-y-auto px-1">
              {resultados.slice(0, MAX_RESULTADOS).map((ejercicio) => {
                const u = uso.get(ejercicio.id);
                const anadido = yaAnadidos.includes(ejercicio.id);
                return (
                  <li key={ejercicio.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onElegir(ejercicio);
                        cerrar(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl border border-transparent p-2 text-left transition-colors hover:border-border hover:bg-accent/60"
                    >
                      <EjercicioThumb ejercicio={ejercicio} size="sm" />
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block truncate text-sm font-medium">{ejercicio.nombre}</span>
                        <GruposBadges grupos={ejercicio.grupos} />
                      </span>
                      <span className="shrink-0 text-right text-xs text-muted-foreground">
                        {anadido ? (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <Check className="size-3.5" /> En este entreno
                          </span>
                        ) : u ? (
                          <>
                            {haceDias(diasEntre(u.ultima, hoy))}
                            <span className="block">{u.veces} {u.veces === 1 ? "vez" : "veces"}</span>
                          </>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
              {resultados.length === 0 ? (
                <li className="py-8 text-center text-sm text-muted-foreground">
                  No hay ningún ejercicio con «{consulta}».
                </li>
              ) : null}
              {resultados.length > MAX_RESULTADOS ? (
                <li className="py-2 text-center text-xs text-muted-foreground">
                  {resultados.length - MAX_RESULTADOS} más: afina la búsqueda o filtra por grupo.
                </li>
              ) : null}
            </ul>

            {!coincidenciaExacta ? (
              <Button variant="outline" className="h-10 w-full border-dashed" onClick={() => setCreando(true)}>
                <Plus className="size-4" />
                {consulta.trim() ? `Crear «${consulta.trim()}»` : "Crear un ejercicio nuevo"}
              </Button>
            ) : null}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
