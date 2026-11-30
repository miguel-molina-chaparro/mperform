"use client";

import { Fragment, useMemo, useState, useTransition, type CSSProperties } from "react";
import {
  CalendarRange,
  ClipboardCopy,
  CopyPlus,
  Hand,
  History,
  Pencil,
  Percent,
  PiggyBank,
  Plus,
  Save,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { eliminarMesAhorroAction, guardarMesAhorroAction } from "@/app/ahorros/actions";
import { CATEGORIAS, euros, importe, tonoAhorro } from "@/components/ahorros/categorias";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  CATEGORIAS_GASTO,
  MESES,
  acumulados,
  calcularAhorro,
  calcularGastos,
  nombreMes,
  ordenMes,
  ordenarMeses,
  resumenAnual,
  semestreDe,
  siguienteMes,
  tasaAhorro,
  trimestreDe,
  type ImportesMes,
  type MesAhorro,
  type MesAhorroInput,
} from "@/lib/ahorros";
import { reportarErrorCliente } from "@/lib/reportar-error-cliente";
import { cn } from "@/lib/utils";

type Campo = keyof ImportesMes;
type Valores = Record<Campo, string>;

const CAMPOS: Campo[] = [...CATEGORIAS_GASTO.map((c) => c.key), "ingresos", "ahorroManual"];
const VALORES_VACIOS = Object.fromEntries(CAMPOS.map((c) => [c, ""])) as Valores;
const MES_ITEMS = MESES.map((label, i) => ({ value: String(i + 1), label }));

function aTexto(valor: number | null): string {
  return valor === null ? "" : String(valor).replace(".", ",");
}

function valoresDe(mes: ImportesMes): Valores {
  return Object.fromEntries(CAMPOS.map((c) => [c, aTexto(mes[c])])) as Valores;
}

/** "" -> null; numero con coma o punto; undefined si no es un numero. */
function leerImporte(texto: string): number | null | undefined {
  const limpio = texto.replace(/\s|€/g, "").replace(",", ".");
  if (limpio === "") return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : undefined;
}

function mesInicial(lista: MesAhorro[]) {
  const ultimo = ordenarMeses(lista, "desc")[0];
  if (ultimo) return siguienteMes(ultimo.anio, ultimo.mes);
  const hoy = new Date();
  return { anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 };
}

function Importe({ valor, className }: { valor: number | null; className?: string }) {
  if (valor === null) return <span className="text-muted-foreground/40">—</span>;
  return <span className={cn("tabular-nums", valor < 0 && "text-success", className)}>{importe(valor)}</span>;
}

export function MesesDashboard({ meses: iniciales }: { meses: MesAhorro[] }) {
  const [lista, setLista] = useState(iniciales);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState(() => mesInicial(iniciales));
  const [anioTexto, setAnioTexto] = useState(() => String(mesInicial(iniciales).anio));
  const [valores, setValores] = useState<Valores>(VALORES_VACIOS);
  const [manual, setManual] = useState(false);
  const [anioFiltro, setAnioFiltro] = useState("todos");
  const [isPending, startTransition] = useTransition();

  const editando = lista.find((m) => m.id === editingId);
  const conflicto = lista.find((m) => m.anio === periodo.anio && m.mes === periodo.mes && m.id !== editingId);

  const leidos = useMemo(
    () => Object.fromEntries(CAMPOS.map((c) => [c, leerImporte(valores[c])])) as Record<Campo, number | null | undefined>,
    [valores],
  );
  const camposConError = CAMPOS.filter((c) => leidos[c] === undefined && (c !== "ahorroManual" || manual));
  const borrador: MesAhorroInput = {
    anio: periodo.anio,
    mes: periodo.mes,
    ...(Object.fromEntries(CAMPOS.map((c) => [c, leidos[c] ?? null])) as ImportesMes),
    ahorroManual: manual ? (leidos.ahorroManual ?? null) : null,
  };
  const gastosVivo = calcularGastos(borrador);
  const ahorroVivo = calcularAhorro(borrador);
  const tasaVivo = tasaAhorro(ahorroVivo, borrador.ingresos ?? 0);
  const reparto = CATEGORIAS.map((c) => ({ ...c, valor: borrador[c.key] ?? 0 })).filter((c) => c.valor > 0);
  const totalReparto = reparto.reduce((s, c) => s + c.valor, 0);

  const anterior = ordenarMeses(lista, "desc").find(
    (m) => ordenMes(m.anio, m.mes) < ordenMes(periodo.anio, periodo.mes) && m.id !== editingId,
  );

  const kpis = useMemo(() => {
    const desc = ordenarMeses(lista, "desc");
    const ultimoAnio = desc[0]?.anio;
    const delAnio = desc.filter((m) => m.anio === ultimoAnio);
    const doce = desc.slice(0, 12);
    const suma = (arr: MesAhorro[], f: (m: MesAhorro) => number) => arr.reduce((s, m) => s + f(m), 0);
    const ahorro12 = suma(doce, calcularAhorro);
    return {
      ultimoAnio,
      ahorroAnio: suma(delAnio, calcularAhorro),
      mesesAnio: delAnio.length,
      media12: doce.length ? ahorro12 / doce.length : 0,
      tasa12: tasaAhorro(ahorro12, suma(doce, (m) => m.ingresos ?? 0)),
      total: suma(desc, calcularAhorro),
      primero: desc.at(-1),
    };
  }, [lista]);

  const anios = useMemo(() => Array.from(new Set(lista.map((m) => m.anio))).sort((a, b) => b - a), [lista]);
  const anioItems = useMemo(
    () => [{ value: "todos", label: "Todos los años" }, ...anios.map((a) => ({ value: String(a), label: String(a) }))],
    [anios],
  );
  const acum = useMemo(() => acumulados(lista), [lista]);
  const resumenes = useMemo(() => new Map(resumenAnual(lista).map((r) => [r.anio, r])), [lista]);

  const grupos = useMemo(() => {
    const visibles = ordenarMeses(
      anioFiltro === "todos" ? lista : lista.filter((m) => String(m.anio) === anioFiltro),
      "desc",
    );
    const porAnio = new Map<number, MesAhorro[]>();
    for (const m of visibles) porAnio.set(m.anio, [...(porAnio.get(m.anio) ?? []), m]);
    return Array.from(porAnio.entries()).map(([anio, filas]) => ({
      anio,
      filas: filas.map((m, i) => {
        // La celda acumulada solo se pinta en la primera fila de su grupo y ocupa todo el grupo.
        const span = (grupo: (mes: number) => number) => {
          if (i > 0 && grupo(filas[i - 1].mes) === grupo(m.mes)) return 0;
          let n = 1;
          while (i + n < filas.length && grupo(filas[i + n].mes) === grupo(m.mes)) n++;
          return n;
        };
        return { mes: m, spanTrimestre: span(trimestreDe), spanSemestre: span(semestreDe) };
      }),
    }));
  }, [lista, anioFiltro]);

  const cambiarPeriodo = (anio: number, mes: number) => setPeriodo({ anio, mes });

  const cargarEnFormulario = (mes: MesAhorro | null) => {
    setEditingId(mes?.id ?? null);
    const p = mes ? { anio: mes.anio, mes: mes.mes } : mesInicial(lista);
    setPeriodo(p);
    setAnioTexto(String(p.anio));
    setValores(mes ? valoresDe(mes) : VALORES_VACIOS);
    setManual(mes?.ahorroManual != null);
    if (mes) document.getElementById("formulario-mes")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const copiarAnterior = () => {
    if (!anterior) return;
    setValores((prev) => ({ ...valoresDe(anterior), ahorroManual: prev.ahorroManual }));
    toast.success(`Copiados los importes de ${nombreMes(anterior.mes)} ${anterior.anio}`);
  };

  const guardar = () => {
    if (camposConError.length > 0) {
      toast.error("Revisa los importes marcados en rojo");
      return;
    }
    if (conflicto) {
      toast.error(`${nombreMes(conflicto.mes)} ${conflicto.anio} ya existe`, {
        description: "Edítalo desde el aviso o cambia el mes.",
      });
      return;
    }
    if (manual && borrador.ahorroManual === null) {
      toast.error("Indica el ahorro manual o desactívalo");
      return;
    }
    startTransition(async () => {
      try {
        const result = await guardarMesAhorroAction(borrador, editingId ?? undefined);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        const guardado = result.data;
        setLista((prev) => [...prev.filter((m) => m.id !== guardado.id), guardado]);
        setEditingId(guardado.id);
        toast.success(`${nombreMes(guardado.mes)} ${guardado.anio} ${editingId ? "actualizado" : "guardado"}`);
      } catch (error) {
        reportarErrorCliente("accion.guardarMesAhorro", error, { anio: borrador.anio, mes: borrador.mes });
        toast.error("No se pudo contactar con el servidor");
      }
    });
  };

  const eliminar = (mes: MesAhorro) => {
    startTransition(async () => {
      try {
        const result = await eliminarMesAhorroAction(mes.id);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        setLista((prev) => prev.filter((m) => m.id !== mes.id));
        if (mes.id === editingId) cargarEnFormulario(null);
        toast.success(`${nombreMes(mes.mes)} ${mes.anio} eliminado`);
      } catch (error) {
        reportarErrorCliente("accion.eliminarMesAhorro", error, { id: mes.id });
        toast.error("No se pudo contactar con el servidor");
      }
    });
  };

  const campoImporte = (campo: Campo, extra?: { className?: string; placeholder?: string }) => (
    <Input
      id={`campo-${campo}`}
      inputMode="decimal"
      autoComplete="off"
      placeholder={extra?.placeholder ?? "0,00"}
      aria-invalid={camposConError.includes(campo) || undefined}
      className={cn("h-9 text-right tabular-nums", extra?.className)}
      value={valores[campo]}
      onChange={(e) => setValores((prev) => ({ ...prev, [campo]: e.target.value }))}
    />
  );

  return (
    <main className="container mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-6">
      <PageHeader icon={PiggyBank} title="Hucha" description="Tus ingresos, gastos y ahorro mes a mes." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={PiggyBank} label={`Ahorrado en ${kpis.ultimoAnio ?? "este año"}`} color="var(--brand)">
          <span className={tonoAhorro(kpis.ahorroAnio)}>{euros(kpis.ahorroAnio)}</span>
          <p className="font-sans text-xs font-normal text-muted-foreground">{kpis.mesesAnio} meses registrados</p>
        </StatCard>
        <StatCard icon={TrendingUp} label="Media mensual (12 meses)" color="var(--brand-2)">
          {euros(kpis.media12)}
        </StatCard>
        <StatCard icon={Percent} label="Tasa de ahorro (12 meses)" color="var(--brand-3)">
          {kpis.tasa12 === null ? "—" : `${(kpis.tasa12 * 100).toFixed(1)} %`}
          <p className="font-sans text-xs font-normal text-muted-foreground">del total ingresado</p>
        </StatCard>
        <StatCard icon={Wallet} label="Total ahorrado" color="var(--success)">
          {euros(kpis.total)}
          {kpis.primero ? (
            <p className="font-sans text-xs font-normal text-muted-foreground">
              desde {nombreMes(kpis.primero.mes).toLowerCase()} de {kpis.primero.anio}
            </p>
          ) : null}
        </StatCard>
      </div>

      <section id="formulario-mes" className="grid scroll-mt-40 gap-5 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              {editando ? "Editar mes" : "Nuevo mes"}
              {editando ? (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                  {nombreMes(editando.mes)} {editando.anio}
                </span>
              ) : null}
            </CardTitle>
            <div className="flex gap-2">
              {anterior ? (
                <Button type="button" variant="outline" size="sm" onClick={copiarAnterior}>
                  <ClipboardCopy className="size-4" />
                  Copiar {nombreMes(anterior.mes).toLowerCase()}
                </Button>
              ) : null}
              {editando ? (
                <Button type="button" variant="outline" size="sm" onClick={() => cargarEnFormulario(null)}>
                  <Plus className="size-4" />
                  Nuevo mes
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-6"
              onSubmit={(e) => {
                e.preventDefault();
                guardar();
              }}
            >
              <div className="grid gap-4 sm:grid-cols-[1fr_140px_1fr]">
                <div className="grid gap-2">
                  <Label className="flex items-center gap-1.5">
                    <CalendarRange className="size-3.5 text-brand" />
                    Mes
                  </Label>
                  <Select
                    items={MES_ITEMS}
                    value={String(periodo.mes)}
                    onValueChange={(v) => cambiarPeriodo(periodo.anio, Number(v))}
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MES_ITEMS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="campo-anio">Año</Label>
                  <Input
                    id="campo-anio"
                    type="number"
                    min={1990}
                    max={2100}
                    className="h-10 tabular-nums"
                    value={anioTexto}
                    onChange={(e) => {
                      setAnioTexto(e.target.value);
                      const n = Number(e.target.value);
                      if (Number.isInteger(n) && n >= 1990 && n <= 2100) cambiarPeriodo(n, periodo.mes);
                    }}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="campo-ingresos" className="flex items-center gap-1.5">
                    <Wallet className="size-3.5 text-success" />
                    Ingresos
                  </Label>
                  {campoImporte("ingresos", {
                    className: "h-10 border-success/40 bg-success/5 text-base font-semibold",
                  })}
                </div>
              </div>

              {conflicto ? (
                <div
                  role="status"
                  className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-warning/50 bg-warning/12 px-3 py-2 text-sm"
                >
                  <CopyPlus className="size-4 shrink-0 text-[color-mix(in_oklch,var(--warning),black_30%)] dark:text-warning" />
                  <span>
                    {nombreMes(conflicto.mes)} {conflicto.anio} ya está registrado.
                  </span>
                  <Button type="button" variant="outline" size="xs" onClick={() => cargarEnFormulario(conflicto)}>
                    Editar ese mes
                  </Button>
                </div>
              ) : null}

              <div className="space-y-3">
                <p className="text-sm font-medium">Gastos</p>
                <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                  {CATEGORIAS.map((categoria) => {
                    const Icon = categoria.icon;
                    const relleno = valores[categoria.key].trim() !== "";
                    return (
                      <label
                        key={categoria.key}
                        htmlFor={`campo-${categoria.key}`}
                        style={{ "--cat": categoria.color } as CSSProperties}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border p-2.5 transition-colors",
                          relleno
                            ? "border-[color-mix(in_oklch,var(--cat),transparent_55%)] bg-[color-mix(in_oklch,var(--cat),transparent_92%)]"
                            : "hover:border-[color-mix(in_oklch,var(--cat),transparent_60%)]",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-lg transition-colors",
                            relleno
                              ? "bg-[var(--cat)] text-white shadow-[0_6px_14px_-6px_var(--cat)]"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="flex-1 text-sm font-medium">{categoria.label}</span>
                        {campoImporte(categoria.key, { className: "w-28" })}
                      </label>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  Deja vacío lo que no aplique. Los importes negativos (devoluciones) restan del gasto.
                </p>
              </div>

              <div className="space-y-3 rounded-xl border border-dashed p-3">
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <Switch checked={manual} onCheckedChange={(v) => setManual(Boolean(v))} />
                  <span className="flex items-center gap-1.5 font-medium">
                    <Hand className="size-3.5 text-brand" />
                    Fijar el ahorro a mano
                  </span>
                </label>
                {manual ? (
                  <div className="flex flex-wrap items-center gap-3">
                    {campoImporte("ahorroManual", { className: "w-36" })}
                    <p className="flex-1 text-xs text-muted-foreground">
                      Para meses sin desglose. Sustituye a Ingresos − Gastos.
                    </p>
                  </div>
                ) : null}
              </div>

              <Button type="submit" size="lg" className="h-10 px-5" disabled={isPending || Boolean(conflicto)}>
                <Save className="size-4" />
                {isPending ? "Guardando..." : editando ? "Guardar cambios" : `Guardar ${nombreMes(periodo.mes).toLowerCase()}`}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5 lg:sticky lg:top-40 lg:h-fit">
          <div className="bg-brand-gradient relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_var(--brand)]">
            <div className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-white/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 size-44 rounded-full bg-white/10 blur-2xl" />
            <p className="relative text-sm font-medium text-white/80">
              Ahorro de {nombreMes(periodo.mes).toLowerCase()} {periodo.anio}
            </p>
            <p className="relative mt-2 font-heading text-4xl font-bold tabular-nums">{euros(ahorroVivo)}</p>
            <div className="relative mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-white/75">Ingresos</p>
                <p className="font-semibold tabular-nums">{euros(borrador.ingresos ?? 0)}</p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-white/75">Gastos</p>
                <p className="font-semibold tabular-nums">{euros(gastosVivo)}</p>
              </div>
            </div>
            <p className="relative mt-3 text-sm text-white/80">
              {manual
                ? "Ahorro fijado a mano."
                : tasaVivo === null
                  ? "Añade los ingresos para ver la tasa de ahorro."
                  : `Ahorras el ${(tasaVivo * 100).toFixed(1)} % de lo que ingresas.`}
            </p>
          </div>

          <Card>
            <CardContent className="space-y-3">
              <p className="text-sm font-medium">Reparto de gastos</p>
              {reparto.length === 0 ? (
                <p className="text-sm text-muted-foreground">Rellena algún gasto para ver el reparto.</p>
              ) : (
                <>
                  <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                    {reparto.map((c) => (
                      <span
                        key={c.key}
                        title={`${c.label}: ${euros(c.valor)}`}
                        className="h-full transition-all"
                        style={{ width: `${(c.valor / totalReparto) * 100}%`, backgroundColor: c.color }}
                      />
                    ))}
                  </div>
                  <ul className="space-y-1.5 text-sm">
                    {[...reparto]
                      .sort((a, b) => b.valor - a.valor)
                      .slice(0, 5)
                      .map((c) => (
                        <li key={c.key} className="flex items-center gap-2">
                          <span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                          <span className="flex-1">{c.label}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {((c.valor / totalReparto) * 100).toFixed(0)} %
                          </span>
                          <span className="w-24 text-right font-medium tabular-nums">{euros(c.valor)}</span>
                        </li>
                      ))}
                  </ul>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <Card>
        <CardHeader className="gap-4 sm:flex sm:items-end sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <History className="size-5 text-brand" />
            Histórico
          </CardTitle>
          <Select items={anioItems} value={anioFiltro} onValueChange={(v) => setAnioFiltro(String(v))}>
            <SelectTrigger className="h-9 w-48 bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {anioItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          <div className="max-h-[640px] overflow-auto rounded-xl border">
            <Table className="min-w-[1320px] text-[13px] [&_td]:px-1.5 [&_th]:px-1.5">
              <TableHeader className="sticky top-0 z-20 bg-muted/90 backdrop-blur">
                <TableRow>
                  <TableHead className="sticky left-0 z-10 bg-muted/95">Mes</TableHead>
                  <TableHead className="text-right">Ingresos</TableHead>
                  <TableHead className="text-right">Gastos</TableHead>
                  <TableHead className="text-right">Ahorro</TableHead>
                  <TableHead className="text-right">Acum. trim.</TableHead>
                  <TableHead className="border-r text-right">Acum. sem.</TableHead>
                  {CATEGORIAS.map((c) => {
                    const Icon = c.icon;
                    return (
                      <TableHead key={c.key} className="text-right">
                        <span className="inline-flex items-center gap-1">
                          <Icon className="size-3.5" style={{ color: c.color }} />
                          {c.label}
                        </span>
                      </TableHead>
                    );
                  })}
                  <TableHead className="sticky right-0 z-10 bg-muted/95 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grupos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={CATEGORIAS.length + 7} className="py-10 text-center text-muted-foreground">
                      Todavía no hay meses. Añade el primero arriba o importa tu Excel.
                    </TableCell>
                  </TableRow>
                ) : (
                  grupos.map(({ anio, filas }) => {
                    const resumen = resumenes.get(anio);
                    return (
                      <Fragment key={anio}>
                        <TableRow className="bg-[color-mix(in_oklch,var(--brand),transparent_92%)] hover:bg-[color-mix(in_oklch,var(--brand),transparent_88%)]">
                          <TableCell colSpan={CATEGORIAS.length + 7} className="py-2">
                            <div className="sticky left-3 flex w-fit flex-wrap items-center gap-x-5 gap-y-1">
                              <span className="font-heading text-base font-bold">{anio}</span>
                              {resumen ? (
                                <>
                                  <span className="text-muted-foreground">
                                    Ingresos <b className="text-foreground tabular-nums">{euros(resumen.ingresos)}</b>
                                  </span>
                                  <span className="text-muted-foreground">
                                    Gastos <b className="text-foreground tabular-nums">{euros(resumen.gastos)}</b>
                                  </span>
                                  <span className="text-muted-foreground">
                                    Ahorro{" "}
                                    <b className={cn("tabular-nums", tonoAhorro(resumen.ahorro))}>
                                      {euros(resumen.ahorro)}
                                    </b>
                                  </span>
                                </>
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                        {filas.map(({ mes, spanTrimestre, spanSemestre }) => {
                          const ahorro = calcularAhorro(mes);
                          const seleccionado = mes.id === editingId;
                          return (
                            <TableRow
                              key={mes.id}
                              data-state={seleccionado ? "selected" : undefined}
                              className={cn(seleccionado && "bg-accent/60 hover:bg-accent/70")}
                            >
                              <TableCell className="sticky left-0 z-10 bg-card font-medium">
                                {nombreMes(mes.mes)}
                              </TableCell>
                              <TableCell className="text-right font-medium">
                                {mes.ingresos === null ? <Importe valor={null} /> : <span className="tabular-nums">{euros(mes.ingresos)}</span>}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">{euros(calcularGastos(mes))}</TableCell>
                              <TableCell className="text-right">
                                <span className="inline-flex items-center gap-1.5">
                                  {mes.ahorroManual !== null ? (
                                    <span title="Ahorro introducido a mano">
                                      <Hand className="size-3.5 text-muted-foreground" />
                                    </span>
                                  ) : null}
                                  <span
                                    className={cn(
                                      "rounded-lg px-2 py-0.5 font-semibold tabular-nums",
                                      ahorro >= 0 ? "bg-success/12 text-success" : "bg-destructive/12 text-destructive",
                                    )}
                                  >
                                    {euros(ahorro)}
                                  </span>
                                </span>
                              </TableCell>
                              {spanTrimestre > 0 ? (
                                <TableCell
                                  rowSpan={spanTrimestre}
                                  className="border-l text-right align-middle font-medium tabular-nums"
                                >
                                  <span className={tonoAhorro(acum.trimestre(mes.anio, mes.mes))}>
                                    {euros(acum.trimestre(mes.anio, mes.mes))}
                                  </span>
                                  <p className="text-[11px] font-normal text-muted-foreground">
                                    T{trimestreDe(mes.mes)}
                                  </p>
                                </TableCell>
                              ) : null}
                              {spanSemestre > 0 ? (
                                <TableCell
                                  rowSpan={spanSemestre}
                                  className="border-x text-right align-middle font-medium tabular-nums"
                                >
                                  <span className={tonoAhorro(acum.semestre(mes.anio, mes.mes))}>
                                    {euros(acum.semestre(mes.anio, mes.mes))}
                                  </span>
                                  <p className="text-[11px] font-normal text-muted-foreground">
                                    S{semestreDe(mes.mes)}
                                  </p>
                                </TableCell>
                              ) : null}
                              {CATEGORIAS.map((c) => (
                                <TableCell key={c.key} className="text-right">
                                  <Importe valor={mes[c.key]} />
                                </TableCell>
                              ))}
                              <TableCell className="sticky right-0 z-10 border-l bg-card">
                                <div className="flex justify-end gap-1">
                                  <Button
                                    size="icon-sm"
                                    variant="ghost"
                                    aria-label={`Editar ${nombreMes(mes.mes)} ${mes.anio}`}
                                    onClick={() => cargarEnFormulario(mes)}
                                  >
                                    <Pencil className="size-4" />
                                  </Button>
                                  <Dialog>
                                    <DialogTrigger
                                      render={
                                        <Button
                                          size="icon-sm"
                                          variant="destructive"
                                          aria-label={`Eliminar ${nombreMes(mes.mes)} ${mes.anio}`}
                                        />
                                      }
                                    >
                                      <Trash2 className="size-4" />
                                    </DialogTrigger>
                                    <DialogContent>
                                      <DialogHeader>
                                        <DialogTitle>Eliminar mes</DialogTitle>
                                        <DialogDescription>
                                          Se borrará {nombreMes(mes.mes).toLowerCase()} de {mes.anio} (ahorro{" "}
                                          {euros(ahorro)}). Esta acción no se puede deshacer.
                                        </DialogDescription>
                                      </DialogHeader>
                                      <DialogFooter>
                                        <Button variant="destructive" onClick={() => eliminar(mes)} disabled={isPending}>
                                          Eliminar
                                        </Button>
                                      </DialogFooter>
                                    </DialogContent>
                                  </Dialog>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
