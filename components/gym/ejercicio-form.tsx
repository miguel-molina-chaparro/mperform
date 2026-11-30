"use client";

import { useEffect, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { ImagePlus, Save, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { guardarEjercicioAction, quitarImagenEjercicioAction, subirImagenEjercicioAction } from "@/app/gym/actions";
import { EjercicioThumb, ICONO_MEDIDA, colorGrupo } from "@/components/gym/grupos";
import { comprimirImagen, formDataImagen } from "@/components/gym/imagen";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { GRUPOS_MUSCULARES, MEDIDAS, slugEjercicio, type Ejercicio, type Medida } from "@/lib/gym";
import { reportarErrorCliente } from "@/lib/reportar-error-cliente";
import { cn } from "@/lib/utils";

type Props = {
  inicial?: Ejercicio | null;
  nombreInicial?: string;
  grupoInicial?: string | null;
  onGuardado: (ejercicio: Ejercicio) => void;
  onCancelar?: () => void;
  /** Se muestra a la izquierda del boton Guardar (p. ej. Eliminar). */
  accionesExtra?: ReactNode;
};

export function EjercicioForm({ inicial, nombreInicial, grupoInicial, onGuardado, onCancelar, accionesExtra }: Props) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? nombreInicial ?? "");
  const [grupos, setGrupos] = useState<string[]>(inicial?.grupos ?? (grupoInicial ? [grupoInicial] : []));
  const [medida, setMedida] = useState<Medida>(inicial?.medida ?? (grupoInicial === "cardio" ? "cardio" : "fuerza"));
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");
  const [nueva, setNueva] = useState<{ archivo: File; url: string } | null>(null);
  const [quitar, setQuitar] = useState(false);
  const [guardando, startTransition] = useTransition();
  const imagenNueva = nueva?.archivo ?? null;

  useEffect(() => {
    if (!nueva) return;
    return () => URL.revokeObjectURL(nueva.url);
  }, [nueva]);

  const imagenMostrada = nueva ? nueva.url : quitar ? null : (inicial?.imagenUrl ?? null);

  const alternarGrupo = (key: string) =>
    setGrupos((prev) => (prev.includes(key) ? prev.filter((g) => g !== key) : [...prev, key].slice(0, 4)));

  const elegirImagen = async (archivo: File) => {
    try {
      const comprimida = await comprimirImagen(archivo);
      setNueva({ archivo: comprimida, url: URL.createObjectURL(comprimida) });
      setQuitar(false);
    } catch (error) {
      reportarErrorCliente("gym.imagen.comprimir", error, { archivo: archivo.name });
      toast.error("No se pudo procesar la imagen");
    }
  };

  const guardar = () => {
    if (nombre.trim().length < 2) return toast.error("Escribe el nombre del ejercicio");
    if (grupos.length === 0) return toast.error("Elige al menos un grupo muscular");
    startTransition(async () => {
      try {
        const r = await guardarEjercicioAction(
          { nombre, grupos, medida, descripcion: descripcion.trim() || null },
          inicial?.id,
        );
        if (!r.ok) {
          toast.error(r.message);
          return;
        }
        let ejercicio = r.data;
        if (imagenNueva) {
          const img = await subirImagenEjercicioAction(ejercicio.id, formDataImagen(imagenNueva));
          if (img.ok) ejercicio = img.data;
          else toast.error(`Ejercicio guardado, pero la imagen falló: ${img.message}`);
        } else if (quitar && inicial?.imagenUrl) {
          const img = await quitarImagenEjercicioAction(ejercicio.id);
          if (img.ok) ejercicio = img.data;
        }
        toast.success(inicial ? "Ejercicio actualizado" : `"${ejercicio.nombre}" añadido al catálogo`);
        onGuardado(ejercicio);
      } catch (error) {
        reportarErrorCliente("accion.guardarEjercicio", error);
        toast.error("No se pudo contactar con el servidor");
      }
    });
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        guardar();
      }}
    >
      <div className="flex gap-4">
        <div className="space-y-2">
          <EjercicioThumb ejercicio={{ nombre, grupos, medida, imagenUrl: null }} src={imagenMostrada} size="lg" />
          <div className="flex gap-1">
            <label
              aria-label="Elegir imagen"
              title="Elegir imagen"
              className={cn(buttonVariants({ variant: "outline", size: "icon-sm" }), "cursor-pointer")}
            >
              <ImagePlus className="size-4" />
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const archivo = e.target.files?.[0];
                  if (archivo) elegirImagen(archivo);
                  e.target.value = "";
                }}
              />
            </label>
            {imagenMostrada ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Quitar imagen"
                onClick={() => {
                  setNueva(null);
                  setQuitar(true);
                }}
              >
                <X className="size-4" />
              </Button>
            ) : null}
          </div>
        </div>
        <div className="grid flex-1 content-start gap-2">
          <Label htmlFor="ejercicio-nombre">Nombre</Label>
          <Input
            id="ejercicio-nombre"
            className="h-10"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej.: Press banca plano (barra)"
            autoFocus={!inicial}
          />
          <p className="text-xs text-muted-foreground">
            Archivo de imagen: <code className="rounded bg-muted px-1">{slugEjercicio(nombre) || "…"}.png</code>
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Grupos musculares</Label>
        <div className="flex flex-wrap gap-1.5">
          {GRUPOS_MUSCULARES.map((g) => {
            const indice = grupos.indexOf(g.key);
            const activo = indice >= 0;
            return (
              <button
                key={g.key}
                type="button"
                onClick={() => alternarGrupo(g.key)}
                style={{ "--g": colorGrupo(g.key) } as CSSProperties}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  activo
                    ? "border-transparent bg-[var(--g)] text-white shadow-[0_4px_10px_-4px_var(--g)]"
                    : "text-muted-foreground hover:border-[color-mix(in_oklch,var(--g),transparent_50%)]",
                )}
              >
                {indice === 0 ? <Star className="size-3" fill="currentColor" /> : null}
                {g.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">El primero que marques (con estrella) es el músculo principal.</p>
      </div>

      <div className="space-y-2">
        <Label>Qué apuntas en cada serie</Label>
        <div className="grid gap-2 sm:grid-cols-3">
          {MEDIDAS.map((m) => {
            const Icon = ICONO_MEDIDA[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setMedida(m.key)}
                className={cn(
                  "flex items-center gap-2 rounded-xl border p-2.5 text-left text-sm transition-colors",
                  medida === m.key ? "border-primary/50 bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-accent",
                )}
              >
                <Icon className={cn("size-4 shrink-0", medida === m.key && "text-primary")} />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="ejercicio-descripcion">Descripción</Label>
        <Textarea
          id="ejercicio-descripcion"
          rows={3}
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Cómo se hace, ajustes de la máquina, consejos…"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>{accionesExtra}</div>
        <div className="flex gap-2">
          {onCancelar ? (
            <Button type="button" variant="outline" onClick={onCancelar}>
              Cancelar
            </Button>
          ) : null}
          <Button type="submit" disabled={guardando}>
            <Save className="size-4" />
            {guardando ? "Guardando..." : inicial ? "Guardar cambios" : "Crear ejercicio"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function BotonEliminar({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="destructive" size="sm" onClick={onClick} disabled={disabled}>
      <Trash2 className="size-4" />
      Eliminar
    </Button>
  );
}
