"use client";

import { useMemo, useState, useTransition, type CSSProperties } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  ArrowDown,
  ArrowUp,
  CalendarIcon,
  CopyPlus,
  History,
  Lightbulb,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { guardarSesionAction } from "@/app/gym/actions";
import { BuscadorEjercicios } from "@/components/gym/buscador-ejercicios";
import { EjercicioThumb, GrupoBadge, GruposBadges, colorGrupo } from "@/components/gym/grupos";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import {
  formatoPeso,
  historialEjercicio,
  resumirSeries,
  sugerirProgresion,
  textoSerie,
  type Ejercicio,
  type EjercicioSesion,
  type Medida,
  type Serie,
  type Sesion,
  type Sugerencia,
} from "@/lib/gym";
import { reportarErrorCliente } from "@/lib/reportar-error-cliente";

export type SerieForm = { reps: string; peso: string; tiempo: string; distancia: string };
export type ItemForm = { key: string; ejercicioId: string; notas: string; series: SerieForm[] };
export type EstadoEditor = { id: string | null; fecha: string; notas: string; items: ItemForm[] };

const SERIE_VACIA: SerieForm = { reps: "", peso: "", tiempo: "", distancia: "" };

function nuevaClave() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random());
}

const texto = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));

/** En cardio el tiempo se escribe en minutos; en ejercicios de tiempo, en segundos. */
export function serieAForm(serie: Partial<Serie>, medida: Medida): SerieForm {
  const segundos = serie.segundos ?? null;
  return {
    reps: texto(serie.reps ?? null),
    peso: texto(serie.peso ?? null),
    tiempo: segundos === null ? "" : texto(medida === "cardio" ? Math.round((segundos / 60) * 100) / 100 : segundos),
    distancia: texto(serie.distancia ?? null),
  };
}

function leerNumero(valor: string): number | null | undefined {
  const limpio = valor.trim().replace(",", ".");
  if (limpio === "") return null;
  const n = Number(limpio);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** undefined en el campo si el texto no es un numero valido. */
function leerSerie(form: SerieForm, medida: Medida) {
  const reps = leerNumero(form.reps);
  const peso = leerNumero(form.peso);
  const tiempo = leerNumero(form.tiempo);
  const distancia = leerNumero(form.distancia);
  return {
    reps: medida === "fuerza" ? (reps === undefined || (reps !== null && !Number.isInteger(reps)) ? undefined : reps) : null,
    peso: medida === "cardio" ? null : peso,
    segundos:
      medida === "fuerza" ? null : tiempo == null ? tiempo : Math.round(medida === "cardio" ? tiempo * 60 : tiempo),
    distancia: medida === "cardio" ? distancia : null,
  };
}

function serieValida(leida: ReturnType<typeof leerSerie>): leida is Serie {
  return Object.values(leida).every((v) => v !== undefined);
}

export function sesionAEstado(sesion: Sesion, catalogo: Map<string, Ejercicio>, opciones?: { vaciar?: boolean; fecha?: string }): EstadoEditor {
  return {
    id: opciones?.vaciar ? null : sesion.id,
    fecha: opciones?.fecha ?? sesion.fecha,
    notas: opciones?.vaciar ? "" : (sesion.notas ?? ""),
    items: sesion.ejercicios.map((e) => {
      const medida = catalogo.get(e.ejercicioId)?.medida ?? "fuerza";
      return {
        key: nuevaClave(),
        ejercicioId: e.ejercicioId,
        notas: opciones?.vaciar ? "" : (e.notas ?? ""),
        series: e.series.map((s) => (opciones?.vaciar ? { ...SERIE_VACIA } : serieAForm(s, medida))),
      };
    }),
  };
}

export function estadoVacio(fecha: string): EstadoEditor {
  return { id: null, fecha, notas: "", items: [] };
}

function aFecha(clave: string): Date {
  const [a, m, d] = clave.split("-").map(Number);
  return new Date(a, m - 1, d);
}

const COLUMNAS: Record<Medida, { campo: keyof SerieForm; label: string; placeholder: string; modo: "decimal" | "numeric" }[]> = {
  fuerza: [
    { campo: "peso", label: "Kg", placeholder: "—", modo: "decimal" },
    { campo: "reps", label: "Reps", placeholder: "0", modo: "numeric" },
  ],
  tiempo: [
    { campo: "tiempo", label: "Seg", placeholder: "0", modo: "numeric" },
    { campo: "peso", label: "Kg (opc.)", placeholder: "—", modo: "decimal" },
  ],
  cardio: [
    { campo: "tiempo", label: "Min", placeholder: "0", modo: "decimal" },
    { campo: "distancia", label: "Km", placeholder: "—", modo: "decimal" },
  ],
};

type ItemProps = {
  item: ItemForm;
  ejercicio: Ejercicio | undefined;
  indice: number;
  total: number;
  anterior: { fecha: string; series: Serie[] } | undefined;
  sugerencia: Sugerencia | null;
  onChange: (item: ItemForm) => void;
  onQuitar: () => void;
  onMover: (direccion: -1 | 1) => void;
};

function ItemEjercicio({ item, ejercicio, indice, total, anterior, sugerencia, onChange, onQuitar, onMover }: ItemProps) {
  const medida = ejercicio?.medida ?? "fuerza";
  const columnas = COLUMNAS[medida];
  const leidas = item.series.map((s) => leerSerie(s, medida));
  const resumen = resumirSeries(leidas.filter(serieValida));

  const cambiarSerie = (i: number, campo: keyof SerieForm, valor: string) =>
    onChange({ ...item, series: item.series.map((s, j) => (j === i ? { ...s, [campo]: valor } : s)) });

  const anadirSerie = () => {
    const ultima = item.series.at(-1);
    onChange({ ...item, series: [...item.series, ultima ? { ...ultima } : { ...SERIE_VACIA }] });
  };

  const aplicarSugerencia = () => {
    if (!sugerencia?.objetivo) return;
    const objetivo = serieAForm(sugerencia.objetivo, medida);
    const n = Math.max(item.series.length, anterior?.series.length ?? 0, 1);
    const series = Array.from({ length: n }, (_, i) => {
      const actual = item.series[i] ?? { ...SERIE_VACIA };
      return {
        reps: sugerencia.objetivo?.reps != null ? objetivo.reps : actual.reps,
        peso: sugerencia.objetivo?.peso != null ? objetivo.peso : actual.peso,
        tiempo: sugerencia.objetivo?.segundos != null ? objetivo.tiempo : actual.tiempo,
        distancia: sugerencia.objetivo?.distancia != null ? objetivo.distancia : actual.distancia,
      };
    });
    onChange({ ...item, series });
  };

  return (
    <div
      style={{ "--g": colorGrupo(ejercicio?.grupos[0]) } as CSSProperties}
      className="overflow-hidden rounded-2xl border bg-card/60"
    >
      <div className="flex items-start gap-3 border-b bg-[color-mix(in_oklch,var(--g),transparent_93%)] p-3">
        {ejercicio ? <EjercicioThumb ejercicio={ejercicio} size="md" /> : null}
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-heading leading-tight font-semibold">
            <span className="mr-1.5 text-muted-foreground">{indice + 1}.</span>
            {ejercicio?.nombre ?? "Ejercicio eliminado del catálogo"}
          </p>
          {ejercicio ? <GruposBadges grupos={ejercicio.grupos} /> : null}
          {anterior ? (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <History className="size-3" />
              {format(aFecha(anterior.fecha), "d MMM", { locale: es })}:{" "}
              {anterior.series.map((s) => textoSerie(s, medida)).join(", ")}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Primera vez que lo registras.</p>
          )}
        </div>
        <div className="flex shrink-0 gap-0.5">
          <Button variant="ghost" size="icon-xs" aria-label="Subir" disabled={indice === 0} onClick={() => onMover(-1)}>
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon-xs" aria-label="Bajar" disabled={indice === total - 1} onClick={() => onMover(1)}>
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon-xs" aria-label="Quitar ejercicio" onClick={onQuitar}>
            <X />
          </Button>
        </div>
      </div>

      <div className="space-y-3 p-3">
        {sugerencia ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-brand-3/40 bg-brand-3/10 px-3 py-2 text-sm">
            <Lightbulb className="size-4 shrink-0 text-[color-mix(in_oklch,var(--brand-3),black_25%)] dark:text-brand-3" />
            <span className="min-w-0 flex-1">
              <b>{sugerencia.titulo}.</b> <span className="text-muted-foreground">{sugerencia.detalle}</span>
            </span>
            {sugerencia.objetivo ? (
              <Button type="button" size="xs" variant="outline" onClick={aplicarSugerencia}>
                <Sparkles className="size-3" />
                Aplicar
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="w-10 pb-1 text-left font-medium">Serie</th>
                <th className="pb-1 text-left font-medium">Anterior</th>
                {columnas.map((c) => (
                  <th key={c.campo} className="w-24 pb-1 text-center font-medium">
                    {c.label}
                  </th>
                ))}
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {item.series.map((serie, i) => {
                const previa = anterior?.series[i];
                return (
                  <tr key={i}>
                    <td className="py-1">
                      <span className="grid size-7 place-items-center rounded-lg bg-[color-mix(in_oklch,var(--g),transparent_85%)] text-xs font-bold text-[color-mix(in_oklch,var(--g),var(--foreground)_25%)]">
                        {i + 1}
                      </span>
                    </td>
                    <td className="py-1 text-xs">
                      {previa ? (
                        <button
                          type="button"
                          title="Copiar a esta serie"
                          className="rounded-md px-1.5 py-1 text-muted-foreground tabular-nums hover:bg-accent hover:text-foreground"
                          onClick={() => {
                            const copia = serieAForm(previa, medida);
                            onChange({ ...item, series: item.series.map((s, j) => (j === i ? copia : s)) });
                          }}
                        >
                          {textoSerie(previa, medida)}
                        </button>
                      ) : (
                        <span className="px-1.5 text-muted-foreground/50">—</span>
                      )}
                    </td>
                    {columnas.map((c) => (
                      <td key={c.campo} className="px-1 py-1">
                        <Input
                          inputMode={c.modo}
                          aria-label={`${c.label} serie ${i + 1}`}
                          placeholder={c.placeholder}
                          aria-invalid={leidas[i][c.campo === "tiempo" ? "segundos" : c.campo] === undefined || undefined}
                          className="h-9 text-center font-semibold tabular-nums"
                          value={serie[c.campo]}
                          onChange={(e) => cambiarSerie(i, c.campo, e.target.value)}
                        />
                      </td>
                    ))}
                    <td className="py-1 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Quitar serie ${i + 1}`}
                        onClick={() => onChange({ ...item, series: item.series.filter((_, j) => j !== i) })}
                      >
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={anadirSerie}>
            <Plus className="size-3.5" />
            Serie
          </Button>
          {anterior ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange({ ...item, series: anterior.series.map((s) => serieAForm(s, medida)) })}
            >
              <CopyPlus className="size-3.5" />
              Repetir la última vez
            </Button>
          ) : null}
          <span className="ml-auto text-xs text-muted-foreground tabular-nums">
            {medida === "fuerza" && resumen.volumen > 0
              ? `${formatoPeso(resumen.volumen)} kg · 1RM est. ${formatoPeso(resumen.e1rm)} kg`
              : medida === "cardio" && resumen.distancia > 0
                ? `${formatoPeso(resumen.distancia)} km`
                : null}
          </span>
        </div>

        <Input
          placeholder="Notas del ejercicio (opcional)"
          className="h-8 text-xs"
          value={item.notas}
          onChange={(e) => onChange({ ...item, notas: e.target.value })}
        />
      </div>
    </div>
  );
}

type Props = {
  inicial: EstadoEditor;
  catalogo: Ejercicio[];
  sesiones: Sesion[];
  hoy: string;
  onGuardada: (sesion: Sesion) => void;
  onEjercicioCreado: (ejercicio: Ejercicio) => void;
  onNuevo: () => void;
  onEditar: (sesion: Sesion) => void;
};

export function EntrenoEditor({ inicial, catalogo, sesiones, hoy, onGuardada, onEjercicioCreado, onNuevo, onEditar }: Props) {
  const [estado, setEstado] = useState(inicial);
  const [buscando, setBuscando] = useState(false);
  const [guardando, startTransition] = useTransition();

  const porId = useMemo(() => new Map(catalogo.map((e) => [e.id, e])), [catalogo]);
  const otrosMismoDia = sesiones.filter((s) => s.fecha === estado.fecha && s.id !== estado.id);

  const contexto = useMemo(
    () =>
      new Map(
        estado.items.map((item) => {
          const ejercicio = porId.get(item.ejercicioId);
          const historial = historialEjercicio(sesiones, item.ejercicioId, estado.id).filter((h) => h.fecha <= estado.fecha);
          const ultimo = historial.at(-1);
          return [
            item.key,
            {
              anterior: ultimo ? { fecha: ultimo.fecha, series: ultimo.series } : undefined,
              sugerencia: ejercicio ? sugerirProgresion(historial, ejercicio) : null,
            },
          ];
        }),
      ),
    [estado.items, estado.id, estado.fecha, porId, sesiones],
  );

  const resumen = useMemo(() => {
    let series = 0;
    let volumen = 0;
    const grupos = new Set<string>();
    for (const item of estado.items) {
      const ejercicio = porId.get(item.ejercicioId);
      const validas = item.series.map((s) => leerSerie(s, ejercicio?.medida ?? "fuerza")).filter(serieValida);
      const r = resumirSeries(validas);
      series += r.series;
      volumen += r.volumen;
      if (r.series > 0 && ejercicio) grupos.add(ejercicio.grupos[0]);
    }
    return { series, volumen: Math.round(volumen), grupos: Array.from(grupos) };
  }, [estado.items, porId]);

  const actualizarItem = (key: string, item: ItemForm) =>
    setEstado((prev) => ({ ...prev, items: prev.items.map((i) => (i.key === key ? item : i)) }));

  const moverItem = (indice: number, direccion: -1 | 1) =>
    setEstado((prev) => {
      const items = [...prev.items];
      const destino = indice + direccion;
      [items[indice], items[destino]] = [items[destino], items[indice]];
      return { ...prev, items };
    });

  const anadirEjercicio = (ejercicio: Ejercicio) => {
    const ultimo = historialEjercicio(sesiones, ejercicio.id, estado.id).at(-1);
    const n = ultimo ? ultimo.series.length : ejercicio.medida === "cardio" ? 1 : 3;
    setEstado((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { key: nuevaClave(), ejercicioId: ejercicio.id, notas: "", series: Array.from({ length: n }, () => ({ ...SERIE_VACIA })) },
      ],
    }));
  };

  const guardar = () => {
    const ejercicios: EjercicioSesion[] = [];
    for (const item of estado.items) {
      const medida = porId.get(item.ejercicioId)?.medida ?? "fuerza";
      const leidas = item.series.map((s) => leerSerie(s, medida));
      if (!leidas.every(serieValida)) {
        toast.error(`Revisa las series de ${porId.get(item.ejercicioId)?.nombre ?? "un ejercicio"}`, {
          description: "Hay valores que no son números válidos (las repeticiones deben ser enteras).",
        });
        return;
      }
      ejercicios.push({ ejercicioId: item.ejercicioId, notas: item.notas.trim() || null, series: leidas as Serie[] });
    }
    if (!ejercicios.some((e) => e.series.some((s) => Object.values(s).some((v) => v !== null)))) {
      toast.error("Añade al menos un ejercicio con alguna serie rellena");
      return;
    }
    startTransition(async () => {
      try {
        const r = await guardarSesionAction(
          { fecha: estado.fecha, notas: estado.notas.trim() || null, ejercicios },
          estado.id ?? undefined,
        );
        if (!r.ok) {
          toast.error(r.message);
          return;
        }
        setEstado((prev) => ({ ...prev, id: r.data.id }));
        onGuardada(r.data);
        toast.success(estado.id ? "Entreno actualizado" : "Entreno guardado");
      } catch (error) {
        reportarErrorCliente("accion.guardarSesionGym", error, { fecha: estado.fecha });
        toast.error("No se pudo contactar con el servidor");
      }
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            {estado.id ? "Editar entreno" : "Nuevo entreno"}
            {estado.id ? (
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                {format(aFecha(estado.fecha), "EEEE d 'de' MMMM", { locale: es })}
              </span>
            ) : null}
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <Popover>
              <PopoverTrigger render={<Button type="button" variant="outline" className="h-9 font-normal" />}>
                <CalendarIcon className="size-4 text-brand" />
                {format(aFecha(estado.fecha), "dd/MM/yyyy")}
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={aFecha(estado.fecha)}
                  defaultMonth={aFecha(estado.fecha)}
                  onSelect={(d) => d && setEstado((prev) => ({ ...prev, fecha: format(d, "yyyy-MM-dd") }))}
                />
              </PopoverContent>
            </Popover>
            {estado.id ? (
              <Button type="button" variant="outline" className="h-9" onClick={onNuevo}>
                <Plus className="size-4" />
                Nuevo
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {otrosMismoDia.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-warning/50 bg-warning/12 px-3 py-2 text-sm">
              <CopyPlus className="size-4 shrink-0 text-[color-mix(in_oklch,var(--warning),black_30%)] dark:text-warning" />
              <span>Ya tienes un entreno guardado ese día.</span>
              <Button type="button" variant="outline" size="xs" onClick={() => onEditar(otrosMismoDia[0])}>
                Editar ese entreno
              </Button>
            </div>
          ) : null}

          {estado.items.length === 0 ? (
            <button
              type="button"
              onClick={() => setBuscando(true)}
              className="group flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[color-mix(in_oklch,var(--brand),transparent_60%)] bg-[color-mix(in_oklch,var(--brand),transparent_94%)] px-6 py-12 text-center transition-colors hover:border-brand"
            >
              <span className="bg-brand-gradient grid size-14 place-items-center rounded-2xl text-white shadow-[0_10px_24px_-10px_var(--brand)] transition-transform group-hover:scale-105">
                <Plus className="size-7" />
              </span>
              <span className="font-medium">Añade el primer ejercicio del día</span>
              <span className="text-xs text-muted-foreground">Busca en tu catálogo o crea uno nuevo.</span>
            </button>
          ) : (
            estado.items.map((item, indice) => (
              <ItemEjercicio
                key={item.key}
                item={item}
                ejercicio={porId.get(item.ejercicioId)}
                indice={indice}
                total={estado.items.length}
                anterior={contexto.get(item.key)?.anterior}
                sugerencia={contexto.get(item.key)?.sugerencia ?? null}
                onChange={(nuevo) => actualizarItem(item.key, nuevo)}
                onQuitar={() => setEstado((prev) => ({ ...prev, items: prev.items.filter((i) => i.key !== item.key) }))}
                onMover={(direccion) => moverItem(indice, direccion)}
              />
            ))
          )}

          {estado.items.length > 0 ? (
            <Button type="button" variant="outline" className="h-10 w-full border-dashed" onClick={() => setBuscando(true)}>
              <Plus className="size-4" />
              Añadir ejercicio
            </Button>
          ) : null}

          <Textarea
            placeholder="Notas del entreno: sensaciones, molestias, cómo dormiste…"
            rows={2}
            value={estado.notas}
            onChange={(e) => setEstado((prev) => ({ ...prev, notas: e.target.value }))}
          />

          <Button type="button" size="lg" className="h-10 px-5" onClick={guardar} disabled={guardando}>
            <Save className="size-4" />
            {guardando ? "Guardando..." : estado.id ? "Guardar cambios" : "Guardar entreno"}
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-5 lg:sticky lg:top-40 lg:h-fit">
        <div className="bg-brand-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_var(--brand)]">
          <div className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-white/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 size-44 rounded-full bg-white/10 blur-2xl" />
          <p className="relative text-sm font-medium text-white/80 first-letter:uppercase">
            {format(aFecha(estado.fecha), "EEEE d 'de' MMMM", { locale: es })}
          </p>
          <p className="relative mt-2 font-heading text-4xl font-bold tabular-nums">
            {formatoPeso(resumen.volumen)} <span className="text-xl">kg</span>
          </p>
          <p className="relative text-sm text-white/80">de volumen total</p>
          <div className="relative mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white/15 px-3 py-2">
              <p className="text-white/75">Ejercicios</p>
              <p className="font-semibold tabular-nums">{estado.items.length}</p>
            </div>
            <div className="rounded-xl bg-white/15 px-3 py-2">
              <p className="text-white/75">Series</p>
              <p className="font-semibold tabular-nums">{resumen.series}</p>
            </div>
          </div>
        </div>

        {resumen.grupos.length > 0 ? (
          <Card>
            <CardContent className="space-y-2">
              <p className="text-sm font-medium">Músculos trabajados</p>
              <div className="flex flex-wrap gap-1.5">
                {resumen.grupos.map((g) => (
                  <GrupoBadge key={g} grupo={g} />
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <BuscadorEjercicios
        open={buscando}
        onOpenChange={setBuscando}
        catalogo={catalogo}
        sesiones={sesiones}
        hoy={hoy}
        yaAnadidos={estado.items.map((i) => i.ejercicioId)}
        onElegir={anadirEjercicio}
        onCreado={(ejercicio) => {
          onEjercicioCreado(ejercicio);
          anadirEjercicio(ejercicio);
        }}
      />
    </div>
  );
}
