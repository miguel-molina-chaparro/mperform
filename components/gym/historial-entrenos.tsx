"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CopyPlus, History, Pencil, Trash2, Trophy } from "lucide-react";

import { EjercicioThumb, GrupoBadge } from "@/components/gym/grupos";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatoPeso, ordenarSesiones, recordsPorSesion, resumenSesion, textoSeries, type Ejercicio, type Sesion } from "@/lib/gym";
import { cn } from "@/lib/utils";

const POR_PAGINA = 8;

function aFecha(clave: string): Date {
  const [a, m, d] = clave.split("-").map(Number);
  return new Date(a, m - 1, d);
}

type Props = {
  sesiones: Sesion[];
  catalogo: Map<string, Ejercicio>;
  editandoId: string | null;
  pendiente: boolean;
  onEditar: (sesion: Sesion) => void;
  onRepetir: (sesion: Sesion) => void;
  onEliminar: (sesion: Sesion) => void;
};

export function HistorialEntrenos({ sesiones, catalogo, editandoId, pendiente, onEditar, onRepetir, onEliminar }: Props) {
  const [mes, setMes] = useState("todos");
  const [visibles, setVisibles] = useState(POR_PAGINA);

  const records = useMemo(() => recordsPorSesion(sesiones), [sesiones]);
  const meses = useMemo(() => {
    const claves = Array.from(new Set(sesiones.map((s) => s.fecha.slice(0, 7)))).sort().reverse();
    return [
      { value: "todos", label: "Todos los meses" },
      ...claves.map((c) => {
        const texto = format(aFecha(`${c}-01`), "MMMM yyyy", { locale: es });
        return { value: c, label: texto.charAt(0).toUpperCase() + texto.slice(1) };
      }),
    ];
  }, [sesiones]);

  const filtradas = ordenarSesiones(
    mes === "todos" ? sesiones : sesiones.filter((s) => s.fecha.startsWith(mes)),
    "desc",
  );

  return (
    <Card>
      <CardHeader className="gap-4 sm:flex sm:items-end sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <History className="size-5 text-brand" />
          Historial
          <span className="text-sm font-normal text-muted-foreground">({sesiones.length} entrenos)</span>
        </CardTitle>
        <Select
          items={meses}
          value={mes}
          onValueChange={(v) => {
            setMes(String(v));
            setVisibles(POR_PAGINA);
          }}
        >
          <SelectTrigger className="h-9 w-52 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {meses.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="space-y-3">
        {filtradas.length === 0 ? (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Aún no hay entrenos guardados. ¡El primero es el más difícil!
          </p>
        ) : null}

        {filtradas.slice(0, visibles).map((sesion) => {
          const r = resumenSesion(sesion, catalogo);
          const fecha = aFecha(sesion.fecha);
          const recordsSesion = sesion.ejercicios.filter((e) => records.has(`${sesion.id}:${e.ejercicioId}`)).length;
          return (
            <article
              key={sesion.id}
              className={cn(
                "rounded-2xl border p-4 transition-colors",
                sesion.id === editandoId ? "border-primary/40 bg-accent/50" : "bg-card/40",
              )}
            >
              <div className="flex flex-wrap items-start gap-4">
                <div className="bg-brand-gradient grid size-14 shrink-0 place-items-center rounded-2xl text-white shadow-[0_8px_20px_-10px_var(--brand)]">
                  <div className="text-center leading-none">
                    <p className="font-heading text-xl font-bold">{format(fecha, "d")}</p>
                    <p className="text-[10px] font-semibold uppercase">{format(fecha, "MMM", { locale: es })}</p>
                  </div>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-heading font-semibold first-letter:uppercase">
                    {format(fecha, "EEEE d 'de' MMMM yyyy", { locale: es })}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    <span>{sesion.ejercicios.length} ejercicios</span>
                    <span>{r.series} series</span>
                    {r.volumen > 0 ? <span>{formatoPeso(r.volumen)} kg</span> : null}
                    {recordsSesion > 0 ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[color-mix(in_oklch,var(--warning),black_30%)] dark:text-warning">
                        <Trophy className="size-3.5" />
                        {recordsSesion} {recordsSesion === 1 ? "récord" : "récords"}
                      </span>
                    ) : null}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {r.grupos.map((g) => (
                      <GrupoBadge key={g} grupo={g} />
                    ))}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button size="icon-sm" variant="ghost" aria-label="Editar entreno" onClick={() => onEditar(sesion)}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Repetir este entreno hoy"
                    title="Repetir este entreno hoy"
                    onClick={() => onRepetir(sesion)}
                  >
                    <CopyPlus className="size-4" />
                  </Button>
                  <Dialog>
                    <DialogTrigger render={<Button size="icon-sm" variant="destructive" aria-label="Eliminar entreno" />}>
                      <Trash2 className="size-4" />
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Eliminar entreno</DialogTitle>
                        <DialogDescription>
                          Se borrará el entreno del {format(fecha, "d 'de' MMMM yyyy", { locale: es })} con sus{" "}
                          {r.series} series. Esta acción no se puede deshacer.
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <Button variant="destructive" onClick={() => onEliminar(sesion)} disabled={pendiente}>
                          Eliminar
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {sesion.ejercicios.map((e, i) => {
                  const ejercicio = catalogo.get(e.ejercicioId);
                  const record = records.has(`${sesion.id}:${e.ejercicioId}`);
                  return (
                    <li key={i} className="flex items-center gap-2.5 rounded-xl bg-muted/50 p-2">
                      {ejercicio ? <EjercicioThumb ejercicio={ejercicio} size="sm" /> : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{ejercicio?.nombre ?? "Ejercicio eliminado"}</p>
                        <p className="truncate text-xs text-muted-foreground tabular-nums">
                          {textoSeries(e.series, ejercicio?.medida ?? "fuerza")}
                        </p>
                      </div>
                      {record ? (
                        <span title="Récord personal">
                          <Trophy className="size-4 shrink-0 text-[color-mix(in_oklch,var(--warning),black_20%)] dark:text-warning" />
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {sesion.notas ? <p className="mt-3 text-sm text-muted-foreground italic">“{sesion.notas}”</p> : null}
            </article>
          );
        })}

        {filtradas.length > visibles ? (
          <Button variant="outline" className="w-full" onClick={() => setVisibles((v) => v + POR_PAGINA)}>
            Ver más ({filtradas.length - visibles} restantes)
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
