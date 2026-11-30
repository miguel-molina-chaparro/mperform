"use client";

import { useMemo, useState, useTransition, type CSSProperties } from "react";
import { CheckCircle2, FileDown, ImageOff, Images, ListChecks, Plus, Search, Upload, XCircle } from "lucide-react";
import { toast } from "sonner";

import { eliminarEjercicioAction, subirImagenEjercicioAction } from "@/app/gym/actions";
import { BotonEliminar, EjercicioForm } from "@/components/gym/ejercicio-form";
import { EjercicioThumb, GrupoBadge, ICONO_MEDIDA, colorGrupo } from "@/components/gym/grupos";
import { comprimirImagen, formDataImagen } from "@/components/gym/imagen";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { GRUPOS_MUSCULARES, buscarEjercicios, nombreGrupo, slugEjercicio, type Ejercicio } from "@/lib/gym";
import { reportarErrorCliente } from "@/lib/reportar-error-cliente";
import { cn } from "@/lib/utils";

type Props = { catalogo: Ejercicio[]; usos: Record<string, number> };

type Emparejado = { archivo: File; ejercicio: Ejercicio | null; estado: "pendiente" | "ok" | "error" };

function SubidaEnLote({ catalogo, onSubida }: { catalogo: Ejercicio[]; onSubida: (e: Ejercicio) => void }) {
  const [filas, setFilas] = useState<Emparejado[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const porSlug = useMemo(() => new Map(catalogo.map((e) => [slugEjercicio(e.nombre), e])), [catalogo]);

  const elegir = (archivos: FileList) => {
    setFilas(
      Array.from(archivos)
        .filter((a) => a.type.startsWith("image/"))
        .map((archivo) => ({
          archivo,
          ejercicio: porSlug.get(slugEjercicio(archivo.name.replace(/\.[^.]+$/, ""))) ?? null,
          estado: "pendiente" as const,
        })),
    );
  };

  const subir = async () => {
    setSubiendo(true);
    let ok = 0;
    for (let i = 0; i < filas.length; i++) {
      const fila = filas[i];
      if (!fila.ejercicio || fila.estado === "ok") continue;
      let estado: Emparejado["estado"] = "error";
      try {
        const r = await subirImagenEjercicioAction(fila.ejercicio.id, formDataImagen(await comprimirImagen(fila.archivo)));
        if (r.ok) {
          estado = "ok";
          ok += 1;
          onSubida(r.data);
        }
      } catch (error) {
        reportarErrorCliente("gym.imagen.lote", error, { archivo: fila.archivo.name });
      }
      setFilas((prev) => prev.map((f, j) => (j === i ? { ...f, estado } : f)));
    }
    setSubiendo(false);
    toast.success(`${ok} ${ok === 1 ? "imagen subida" : "imágenes subidas"}`);
  };

  const emparejados = filas.filter((f) => f.ejercicio).length;
  const hechas = filas.filter((f) => f.estado !== "pendiente").length;

  return (
    <div className="space-y-4">
      <label className="group flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[color-mix(in_oklch,var(--brand),transparent_60%)] bg-[color-mix(in_oklch,var(--brand),transparent_94%)] px-6 py-8 text-center transition-colors hover:border-brand">
        <Images className="size-8 text-brand" />
        <span className="font-medium">Elige varias imágenes a la vez</span>
        <span className="text-xs text-muted-foreground">
          Cada archivo se asigna al ejercicio con su mismo nombre, p. ej.{" "}
          <code className="rounded bg-muted px-1">press-banca-plano-barra.png</code>
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) elegir(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {filas.length > 0 ? (
        <>
          <p className="text-sm">
            <b>{emparejados}</b> de {filas.length} archivos coinciden con un ejercicio.
          </p>
          <ul className="max-h-72 space-y-1 overflow-y-auto rounded-xl border p-2 text-sm">
            {filas.map((f, i) => (
              <li key={i} className="flex items-center gap-2">
                {f.estado === "ok" ? (
                  <CheckCircle2 className="size-4 shrink-0 text-success" />
                ) : f.estado === "error" || !f.ejercicio ? (
                  <XCircle className="size-4 shrink-0 text-destructive" />
                ) : (
                  <span className="size-4 shrink-0 rounded-full border-2 border-muted-foreground/30" />
                )}
                <span className="truncate text-muted-foreground">{f.archivo.name}</span>
                <span className="ml-auto truncate font-medium">{f.ejercicio?.nombre ?? "Sin coincidencia"}</span>
              </li>
            ))}
          </ul>
          {subiendo ? (
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="bg-brand-gradient h-full transition-all" style={{ width: `${(hechas / filas.length) * 100}%` }} />
            </div>
          ) : null}
          <Button className="h-10 w-full" onClick={subir} disabled={subiendo || emparejados === 0}>
            <Upload className="size-4" />
            {subiendo ? `Subiendo ${hechas}/${filas.length}...` : `Subir ${emparejados} imágenes`}
          </Button>
        </>
      ) : null}
    </div>
  );
}

export function CatalogoDashboard({ catalogo: inicial, usos }: Props) {
  const [catalogo, setCatalogo] = useState(inicial);
  const [consulta, setConsulta] = useState("");
  const [grupo, setGrupo] = useState<string | null>(null);
  const [soloSinImagen, setSoloSinImagen] = useState(false);
  const [editando, setEditando] = useState<Ejercicio | "nuevo" | null>(null);
  const [lote, setLote] = useState(false);
  const [pendiente, startTransition] = useTransition();

  const reemplazar = (e: Ejercicio) => setCatalogo((prev) => [...prev.filter((x) => x.id !== e.id), e]);

  const filtrados = useMemo(
    () => buscarEjercicios(catalogo, consulta, grupo).filter((e) => !soloSinImagen || !e.imagenUrl),
    [catalogo, consulta, grupo, soloSinImagen],
  );

  const secciones = useMemo(
    () =>
      GRUPOS_MUSCULARES.map((g) => ({ ...g, ejercicios: filtrados.filter((e) => e.grupos[0] === g.key) })).filter(
        (s) => s.ejercicios.length > 0,
      ),
    [filtrados],
  );

  const conImagen = catalogo.filter((e) => e.imagenUrl).length;

  const descargarNombres = () => {
    const lineas = [...catalogo]
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
      .map((e) => `${slugEjercicio(e.nombre)}.png\t${e.nombre}\t${e.grupos.map(nombreGrupo).join(", ")}`);
    const blob = new Blob([["archivo\tejercicio\tgrupos", ...lineas].join("\n")], { type: "text/tab-separated-values" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nombres-imagenes-ejercicios.tsv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const eliminar = (ejercicio: Ejercicio) => {
    startTransition(async () => {
      try {
        const r = await eliminarEjercicioAction(ejercicio.id);
        if (!r.ok) {
          toast.error(r.message);
          return;
        }
        setCatalogo((prev) => prev.filter((e) => e.id !== ejercicio.id));
        setEditando(null);
        toast.success(`"${ejercicio.nombre}" eliminado`);
      } catch (error) {
        reportarErrorCliente("accion.eliminarEjercicio", error, { id: ejercicio.id });
        toast.error("No se pudo contactar con el servidor");
      }
    });
  };

  return (
    <main className="container mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader
        icon={ListChecks}
        title="Ejercicios"
        description={`${catalogo.length} ejercicios en tu catálogo · ${conImagen} con imagen`}
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={descargarNombres}>
            <FileDown className="size-4" />
            Nombres de archivo
          </Button>
          <Button variant="outline" onClick={() => setLote(true)}>
            <Images className="size-4" />
            Subir imágenes
          </Button>
          <Button onClick={() => setEditando("nuevo")}>
            <Plus className="size-4" />
            Nuevo ejercicio
          </Button>
        </div>
      </PageHeader>

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-10 bg-card pl-9"
              placeholder="Buscar ejercicio…"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Switch checked={soloSinImagen} onCheckedChange={(v) => setSoloSinImagen(Boolean(v))} />
            <ImageOff className="size-4" />
            Solo sin imagen
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setGrupo(null)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs font-medium",
              grupo === null ? "border-primary/40 bg-primary/12 text-primary" : "bg-card text-muted-foreground",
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
                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                grupo === g.key
                  ? "border-transparent bg-[var(--g)] text-white"
                  : "bg-card text-muted-foreground hover:border-[color-mix(in_oklch,var(--g),transparent_50%)]",
              )}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {secciones.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No hay ejercicios que coincidan.{" "}
          <Button variant="link" className="px-1" onClick={() => setEditando("nuevo")}>
            Crea uno nuevo
          </Button>
        </div>
      ) : null}

      {secciones.map((seccion) => (
        <section key={seccion.key} className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: colorGrupo(seccion.key) }} />
            {seccion.label}
            <span className="text-sm font-normal text-muted-foreground">{seccion.ejercicios.length}</span>
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {seccion.ejercicios.map((e) => {
              const Icon = ICONO_MEDIDA[e.medida];
              const veces = usos[e.id] ?? 0;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setEditando(e)}
                  className="flex items-center gap-3 rounded-2xl border bg-card/70 p-2.5 text-left backdrop-blur transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <EjercicioThumb ejercicio={e} size="md" />
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="line-clamp-2 text-sm leading-tight font-medium">{e.nombre}</span>
                    <span className="flex flex-wrap items-center gap-1">
                      {e.grupos.slice(1).map((g) => (
                        <GrupoBadge key={g} grupo={g} secundario />
                      ))}
                      {e.medida !== "fuerza" ? <Icon className="size-3.5 text-muted-foreground" /> : null}
                      {veces > 0 ? (
                        <span className="text-[11px] text-muted-foreground">
                          {veces} {veces === 1 ? "entreno" : "entrenos"}
                        </span>
                      ) : null}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <Dialog open={editando !== null} onOpenChange={(abierto) => !abierto && setEditando(null)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editando === "nuevo" ? "Nuevo ejercicio" : "Editar ejercicio"}</DialogTitle>
            <DialogDescription>
              {editando === "nuevo"
                ? "Quedará guardado para usarlo en cualquier entreno."
                : editando && usos[editando.id]
                  ? `Aparece en ${usos[editando.id]} ${usos[editando.id] === 1 ? "entreno" : "entrenos"}.`
                  : "Todavía no lo has usado en ningún entreno."}
            </DialogDescription>
          </DialogHeader>
          {editando ? (
            <EjercicioForm
              key={editando === "nuevo" ? "nuevo" : editando.id}
              inicial={editando === "nuevo" ? null : editando}
              nombreInicial={editando === "nuevo" ? consulta : undefined}
              grupoInicial={editando === "nuevo" ? grupo : undefined}
              onCancelar={() => setEditando(null)}
              onGuardado={(e) => {
                reemplazar(e);
                setEditando(null);
              }}
              accionesExtra={
                editando !== "nuevo" ? <BotonEliminar onClick={() => eliminar(editando)} disabled={pendiente} /> : null
              }
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={lote} onOpenChange={setLote}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Subir imágenes en lote</DialogTitle>
            <DialogDescription>
              Descarga «Nombres de archivo» para saber cómo llamar a cada imagen.
            </DialogDescription>
          </DialogHeader>
          <SubidaEnLote catalogo={catalogo} onSubida={reemplazar} />
        </DialogContent>
      </Dialog>
    </main>
  );
}
