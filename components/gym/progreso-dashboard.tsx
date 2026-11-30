"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  Dumbbell,
  Gauge,
  Layers,
  Lightbulb,
  Scale,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceArea,
  XAxis,
  YAxis,
} from "recharts";

import { EjercicioThumb, GruposBadges, colorGrupo } from "@/components/gym/grupos";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calcularRecords,
  diasDesdeGrupo,
  formatoDuracion,
  formatoPeso,
  historialEjercicio,
  inicioSemana,
  mejorasGenerales,
  nombreGrupo,
  porSemana,
  recordsPorSesion,
  seriesPorGrupo,
  sugerirProgresion,
  textoSeries,
  type Ejercicio,
  type Mejora,
  type Sesion,
  type Sugerencia,
} from "@/lib/gym";
import { cn } from "@/lib/utils";

type Props = { catalogo: Ejercicio[]; sesiones: Sesion[] };

function aFecha(clave: string): Date {
  const [a, m, d] = clave.split("-").map(Number);
  return new Date(a, m - 1, d);
}

const fechaCorta = (clave: string) => format(aFecha(clave), "d MMM", { locale: es });

function restarDias(clave: string, dias: number): string {
  const d = aFecha(clave);
  d.setDate(d.getDate() - dias);
  return format(d, "yyyy-MM-dd");
}

function Record({ icon: Icon, label, valor, fecha }: { icon: LucideIcon; label: string; valor: string; fecha?: string }) {
  return (
    <div className="rounded-xl border bg-card/60 p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5 text-brand" />
        {label}
      </p>
      <p className="mt-1 font-heading text-xl font-bold tabular-nums">{valor}</p>
      {fecha ? <p className="text-xs text-muted-foreground">{fechaCorta(fecha)}</p> : null}
    </div>
  );
}

const ESTILO_SUGERENCIA: Record<Sugerencia["tipo"], { color: string; icon: LucideIcon }> = {
  subir_peso: { color: "var(--success)", icon: TrendingUp },
  lastre: { color: "var(--success)", icon: TrendingUp },
  subir_reps: { color: "var(--brand)", icon: Activity },
  tiempo: { color: "var(--brand)", icon: Activity },
  cardio: { color: "var(--brand)", icon: Activity },
  estancado: { color: "var(--warning)", icon: AlertTriangle },
};

const ESTILO_MEJORA: Record<Mejora["tipo"], { color: string; icon: LucideIcon }> = {
  volumen: { color: "var(--brand-3)", icon: Layers },
  olvidado: { color: "var(--warning)", icon: CalendarClock },
  equilibrio: { color: "var(--brand-2)", icon: Scale },
  frecuencia: { color: "var(--brand)", icon: Gauge },
};

function TarjetaConsejo({
  color,
  icon: Icon,
  titulo,
  detalle,
  extra,
}: {
  color: string;
  icon: LucideIcon;
  titulo: string;
  detalle: string;
  extra?: React.ReactNode;
}) {
  return (
    <div
      style={{ "--c": color } as CSSProperties}
      className="flex gap-3 rounded-2xl border border-[color-mix(in_oklch,var(--c),transparent_65%)] bg-[color-mix(in_oklch,var(--c),transparent_92%)] p-3"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--c)] text-white">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        {extra}
        <p className="text-sm font-semibold">{titulo}</p>
        <p className="text-sm text-muted-foreground">{detalle}</p>
      </div>
    </div>
  );
}

export function ProgresoDashboard({ catalogo, sesiones }: Props) {
  const hoy = format(new Date(), "yyyy-MM-dd");
  const porId = useMemo(() => new Map(catalogo.map((e) => [e.id, e])), [catalogo]);

  const usados = useMemo(() => {
    const veces = new Map<string, number>();
    for (const s of sesiones) for (const e of s.ejercicios) veces.set(e.ejercicioId, (veces.get(e.ejercicioId) ?? 0) + 1);
    return Array.from(veces.entries())
      .filter(([id]) => porId.has(id))
      .sort((a, b) => b[1] - a[1])
      .map(([id, n]) => ({ value: id, label: `${porId.get(id)!.nombre} (${n})` }));
  }, [sesiones, porId]);

  const [elegido, setElegido] = useState<string | null>(null);
  const ejercicioId = elegido ?? usados[0]?.value ?? null;
  const ejercicio = ejercicioId ? porId.get(ejercicioId) : undefined;

  const historial = useMemo(
    () => (ejercicioId ? historialEjercicio(sesiones, ejercicioId) : []),
    [sesiones, ejercicioId],
  );
  const records = useMemo(() => calcularRecords(historial), [historial]);
  const recordsSesion = useMemo(() => recordsPorSesion(sesiones), [sesiones]);
  const sugerencia = ejercicio ? sugerirProgresion(historial, ejercicio) : null;
  const conPeso = historial.some((h) => (h.resumen.pesoMax ?? 0) > 0);

  const serieEjercicio = historial.map((h) => ({
    etiqueta: fechaCorta(h.fecha),
    e1rm: h.resumen.e1rm || null,
    pesoMax: h.resumen.pesoMax,
    repsMax: h.resumen.repsMax,
    volumen: h.resumen.volumen,
    segundos: h.resumen.segundosMax,
    minutos: Math.round(h.resumen.segundos / 6) / 10,
    distancia: h.resumen.distancia || null,
  }));

  const semanas = useMemo(() => porSemana(sesiones, porId, 12, hoy), [sesiones, porId, hoy]);
  const hace28 = restarDias(hoy, 27);
  const grupos = useMemo(
    () =>
      seriesPorGrupo(sesiones, porId, hace28)
        .map((g) => ({ ...g, semanal: Math.round((g.series / 4) * 10) / 10, label: nombreGrupo(g.grupo), color: colorGrupo(g.grupo) }))
        .filter((g) => g.series > 0)
        .sort((a, b) => b.semanal - a.semanal),
    [sesiones, porId, hace28],
  );
  const topeSeries = Math.max(25, Math.ceil(Math.max(0, ...grupos.map((g) => g.semanal)) / 5) * 5);
  const dias = useMemo(() => diasDesdeGrupo(sesiones, porId, hoy), [sesiones, porId, hoy]);
  const mejoras = useMemo(() => mejorasGenerales(sesiones, porId, hoy), [sesiones, porId, hoy]);

  const objetivos = useMemo(() => {
    const hace30 = restarDias(hoy, 30);
    const recientes = new Set(sesiones.filter((s) => s.fecha >= hace30).flatMap((s) => s.ejercicios.map((e) => e.ejercicioId)));
    const orden: Sugerencia["tipo"][] = ["estancado", "subir_peso", "lastre", "subir_reps", "tiempo", "cardio"];
    return Array.from(recientes)
      .map((id) => porId.get(id))
      .filter((e): e is Ejercicio => Boolean(e))
      .map((e) => ({ ejercicio: e, sugerencia: sugerirProgresion(historialEjercicio(sesiones, e.id), e) }))
      .filter((o): o is { ejercicio: Ejercicio; sugerencia: Sugerencia } => o.sugerencia !== null)
      .sort((a, b) => orden.indexOf(a.sugerencia.tipo) - orden.indexOf(b.sugerencia.tipo));
  }, [sesiones, porId, hoy]);

  const kpis = useMemo(() => {
    const mes = hoy.slice(0, 7);
    const semanaActual = inicioSemana(hoy);
    const ultimas4 = sesiones.filter((s) => s.fecha >= hace28 && s.fecha <= hoy).length;
    const delMes = sesiones.filter((s) => s.fecha.startsWith(mes));
    return {
      total: sesiones.length,
      porSemana: Math.round((ultimas4 / 4) * 10) / 10,
      recordsMes: delMes.reduce((n, s) => n + s.ejercicios.filter((e) => recordsSesion.has(`${s.id}:${e.ejercicioId}`)).length, 0),
      seriesSemana: semanas.find((w) => w.inicio === semanaActual)?.series ?? 0,
    };
  }, [sesiones, hoy, hace28, recordsSesion, semanas]);

  if (sesiones.length === 0) {
    return (
      <main className="container mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
        <PageHeader icon={TrendingUp} title="Progreso" description="Tus marcas, tendencias y siguientes objetivos." />
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Cuando guardes tus primeros entrenos verás aquí tu evolución y sugerencias para mejorar.
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="container mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader icon={TrendingUp} title="Progreso" description="Tus marcas, tendencias y siguientes objetivos." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={Dumbbell} label="Entrenos registrados" color="var(--brand)">
          {kpis.total}
        </StatCard>
        <StatCard icon={Gauge} label="Entrenos por semana (4 sem.)" color="var(--brand-2)">
          {formatoPeso(kpis.porSemana)}
        </StatCard>
        <StatCard icon={Layers} label="Series esta semana" color="var(--brand-3)">
          {kpis.seriesSemana}
        </StatCard>
        <StatCard icon={Trophy} label="Récords este mes" color="var(--warning)">
          {kpis.recordsMes}
        </StatCard>
      </div>

      <Tabs defaultValue="ejercicio">
        <TabsList className="w-full justify-start overflow-auto rounded-xl bg-card/70 p-1 backdrop-blur">
          <TabsTrigger value="ejercicio">Por ejercicio</TabsTrigger>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="mejoras">Mejoras</TabsTrigger>
        </TabsList>

        <TabsContent value="ejercicio" className="space-y-4">
          <Select items={usados} value={ejercicioId} onValueChange={(v) => setElegido(String(v))}>
            <SelectTrigger className="h-10 w-full bg-card sm:w-96">
              <SelectValue placeholder="Elige un ejercicio" />
            </SelectTrigger>
            <SelectContent>
              {usados.map((u) => (
                <SelectItem key={u.value} value={u.value}>
                  {u.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {ejercicio ? (
            <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
              <div className="space-y-4">
                <Card>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                      <EjercicioThumb ejercicio={ejercicio} size="lg" />
                      <div className="min-w-0 space-y-1">
                        <p className="font-heading leading-tight font-semibold">{ejercicio.nombre}</p>
                        <GruposBadges grupos={ejercicio.grupos} />
                        <p className="text-xs text-muted-foreground">{historial.length} sesiones</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {ejercicio.medida === "fuerza" && records.pesoMax ? (
                        <Record
                          icon={Trophy}
                          label="Peso máximo"
                          valor={`${formatoPeso(records.pesoMax.valor)} kg${records.pesoMax.reps ? ` × ${records.pesoMax.reps}` : ""}`}
                          fecha={records.pesoMax.fecha}
                        />
                      ) : null}
                      {ejercicio.medida === "fuerza" && records.e1rm ? (
                        <Record icon={Gauge} label="1RM estimado" valor={`${formatoPeso(records.e1rm.valor)} kg`} fecha={records.e1rm.fecha} />
                      ) : null}
                      {ejercicio.medida === "fuerza" && records.volumen ? (
                        <Record icon={Layers} label="Mejor volumen" valor={`${formatoPeso(records.volumen.valor)} kg`} fecha={records.volumen.fecha} />
                      ) : null}
                      {records.repsMax && !conPeso ? (
                        <Record icon={Activity} label="Más repeticiones" valor={String(records.repsMax.valor)} fecha={records.repsMax.fecha} />
                      ) : null}
                      {ejercicio.medida === "tiempo" && records.segundosMax ? (
                        <Record
                          icon={Trophy}
                          label="Mejor serie"
                          valor={formatoDuracion(records.segundosMax.valor)}
                          fecha={records.segundosMax.fecha}
                        />
                      ) : null}
                      {ejercicio.medida === "cardio" && records.distanciaMax ? (
                        <Record
                          icon={Trophy}
                          label="Más distancia"
                          valor={`${formatoPeso(records.distanciaMax.valor)} km`}
                          fecha={records.distanciaMax.fecha}
                        />
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
                {sugerencia ? (
                  <TarjetaConsejo
                    {...ESTILO_SUGERENCIA[sugerencia.tipo]}
                    titulo={`Próximo objetivo: ${sugerencia.titulo}`}
                    detalle={sugerencia.detalle}
                  />
                ) : null}
              </div>

              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Evolución</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {historial.length < 2 ? (
                      <p className="py-10 text-center text-sm text-muted-foreground">
                        Con dos sesiones o más verás aquí la gráfica.
                      </p>
                    ) : ejercicio.medida === "cardio" ? (
                      <ChartContainer
                        className="aspect-auto h-72"
                        config={{ distancia: { label: "Km", color: "var(--brand)" }, minutos: { label: "Minutos", color: "var(--brand-2)" } }}
                      >
                        <LineChart data={serieEjercicio}>
                          <CartesianGrid vertical={false} />
                          <XAxis dataKey="etiqueta" tickLine={false} minTickGap={16} />
                          <YAxis width={40} />
                          <ChartTooltip content={<ChartTooltipContent formatValue={formatoPeso} />} />
                          <Line dataKey="distancia" stroke="var(--color-distancia)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                          <Line dataKey="minutos" stroke="var(--color-minutos)" strokeWidth={2} dot={{ r: 2 }} />
                          <ChartLegend content={<ChartLegendContent />} />
                        </LineChart>
                      </ChartContainer>
                    ) : ejercicio.medida === "tiempo" ? (
                      <ChartContainer className="aspect-auto h-72" config={{ segundos: { label: "Mejor serie (s)", color: "var(--brand)" } }}>
                        <AreaChart data={serieEjercicio}>
                          <CartesianGrid vertical={false} />
                          <XAxis dataKey="etiqueta" tickLine={false} minTickGap={16} />
                          <YAxis width={40} />
                          <ChartTooltip content={<ChartTooltipContent formatValue={(v) => formatoDuracion(v)} />} />
                          <Area dataKey="segundos" stroke="var(--color-segundos)" fill="var(--color-segundos)" fillOpacity={0.2} strokeWidth={2.5} />
                        </AreaChart>
                      </ChartContainer>
                    ) : conPeso ? (
                      <ChartContainer
                        className="aspect-auto h-72"
                        config={{
                          e1rm: { label: "1RM estimado", color: "var(--brand)" },
                          pesoMax: { label: "Peso máximo", color: "var(--brand-2)" },
                        }}
                      >
                        <LineChart data={serieEjercicio}>
                          <CartesianGrid vertical={false} />
                          <XAxis dataKey="etiqueta" tickLine={false} minTickGap={16} />
                          <YAxis width={44} domain={["auto", "auto"]} />
                          <ChartTooltip content={<ChartTooltipContent formatValue={(v) => `${formatoPeso(v)} kg`} />} />
                          <Line dataKey="e1rm" stroke="var(--color-e1rm)" strokeWidth={2.5} dot={{ r: 3 }} />
                          <Line dataKey="pesoMax" stroke="var(--color-pesoMax)" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 2 }} />
                          <ChartLegend content={<ChartLegendContent />} />
                        </LineChart>
                      </ChartContainer>
                    ) : (
                      <ChartContainer className="aspect-auto h-72" config={{ repsMax: { label: "Mejor serie (reps)", color: "var(--brand)" } }}>
                        <BarChart data={serieEjercicio}>
                          <CartesianGrid vertical={false} />
                          <XAxis dataKey="etiqueta" tickLine={false} minTickGap={16} />
                          <YAxis width={32} allowDecimals={false} />
                          <ChartTooltip content={<ChartTooltipContent formatValue={(v) => String(v)} />} />
                          <Bar dataKey="repsMax" fill="var(--color-repsMax)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                        </BarChart>
                      </ChartContainer>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Todas las sesiones</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="max-h-80 overflow-auto rounded-xl border">
                      <Table>
                        <TableHeader className="sticky top-0 bg-muted/90 backdrop-blur">
                          <TableRow>
                            <TableHead>Fecha</TableHead>
                            <TableHead>Series</TableHead>
                            {ejercicio.medida === "fuerza" && conPeso ? (
                              <>
                                <TableHead className="text-right">Volumen</TableHead>
                                <TableHead className="text-right">1RM est.</TableHead>
                              </>
                            ) : null}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {[...historial].reverse().map((h) => (
                            <TableRow key={h.sesionId}>
                              <TableCell className="whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5">
                                  {format(aFecha(h.fecha), "dd/MM/yyyy")}
                                  {recordsSesion.has(`${h.sesionId}:${ejercicio.id}`) ? (
                                    <Trophy className="size-3.5 text-[color-mix(in_oklch,var(--warning),black_20%)] dark:text-warning" />
                                  ) : null}
                                </span>
                              </TableCell>
                              <TableCell className="text-muted-foreground tabular-nums">{textoSeries(h.series, ejercicio.medida)}</TableCell>
                              {ejercicio.medida === "fuerza" && conPeso ? (
                                <>
                                  <TableCell className="text-right tabular-nums">{formatoPeso(h.resumen.volumen)} kg</TableCell>
                                  <TableCell className="text-right font-medium tabular-nums">{formatoPeso(h.resumen.e1rm)} kg</TableCell>
                                </>
                              ) : null}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="general" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Entrenos por semana</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={{ entrenos: { label: "Entrenos", color: "var(--brand)" } }}>
                <BarChart data={semanas}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="etiqueta" tickLine={false} minTickGap={8} />
                  <YAxis width={28} allowDecimals={false} />
                  <ChartTooltip content={<ChartTooltipContent formatValue={(v) => String(v)} />} />
                  <Bar dataKey="entrenos" fill="var(--color-entrenos)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Volumen semanal (kg)</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={{ volumen: { label: "Volumen", color: "var(--brand-2)" } }}>
                <AreaChart data={semanas}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="etiqueta" tickLine={false} minTickGap={8} />
                  <YAxis width={56} tickFormatter={(v: number) => formatoPeso(v)} />
                  <ChartTooltip content={<ChartTooltipContent formatValue={(v) => `${formatoPeso(v)} kg`} />} />
                  <Area dataKey="volumen" stroke="var(--color-volumen)" fill="var(--color-volumen)" fillOpacity={0.2} strokeWidth={2.5} />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Series semanales por músculo (últimas 4 semanas)</CardTitle>
            </CardHeader>
            <CardContent>
              {grupos.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">Sin entrenos en las últimas 4 semanas.</p>
              ) : (
                <>
                  <div style={{ height: Math.max(180, grupos.length * 30 + 40) }}>
                    <ChartContainer className="aspect-auto h-full" config={{ semanal: { label: "Series/semana" } }}>
                      <BarChart data={grupos} layout="vertical" margin={{ left: 8 }}>
                        <CartesianGrid horizontal={false} />
                        <ReferenceArea x1={10} x2={20} fill="var(--success)" fillOpacity={0.1} />
                        <XAxis type="number" domain={[0, topeSeries]} ticks={Array.from({ length: topeSeries / 5 + 1 }, (_, i) => i * 5)} />
                        <YAxis type="category" dataKey="label" width={110} tickLine={false} />
                        <ChartTooltip content={<ChartTooltipContent formatValue={(v) => formatoPeso(v)} />} />
                        <Bar dataKey="semanal" radius={[0, 6, 6, 0]} maxBarSize={18}>
                          {grupos.map((g) => (
                            <Cell key={g.grupo} fill={g.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ChartContainer>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    La franja verde marca 10–20 series semanales, el rango que se suele recomendar para ganar músculo. Los
                    músculos secundarios de un ejercicio cuentan media serie.
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Días desde el último entreno</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-2 sm:grid-cols-2">
                {dias
                  .filter((d) => d.grupo !== "cardio" && d.grupo !== "funcional")
                  .map((d) => (
                    <li key={d.grupo} className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: colorGrupo(d.grupo) }} />
                      <span className="flex-1">{nombreGrupo(d.grupo)}</span>
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
                          d.dias === null
                            ? "text-muted-foreground"
                            : d.dias < 7
                              ? "bg-success/15 text-success"
                              : d.dias < 14
                                ? "bg-warning/18 text-[color-mix(in_oklch,var(--warning),black_35%)] dark:text-warning"
                                : "bg-destructive/12 text-destructive",
                        )}
                      >
                        {d.dias === null ? "nunca" : d.dias === 0 ? "hoy" : `${d.dias} d`}
                      </span>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mejoras" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="size-5 text-brand" />
                Siguiente objetivo por ejercicio
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {objetivos.length === 0 ? (
                <p className="text-sm text-muted-foreground">No has entrenado nada en los últimos 30 días.</p>
              ) : (
                objetivos.map(({ ejercicio: e, sugerencia: s }) => (
                  <TarjetaConsejo
                    key={e.id}
                    {...ESTILO_SUGERENCIA[s.tipo]}
                    titulo={s.titulo}
                    detalle={s.detalle}
                    extra={<p className="text-xs font-medium text-muted-foreground">{e.nombre}</p>}
                  />
                ))
              )}
              <p className="pt-2 text-xs text-muted-foreground">
                Se usa doble progresión: con el mismo peso sube repeticiones hasta el tope del rango (12, o 6 si entrenas
                pesado) y entonces sube el peso. Tres sesiones sin mejorar el 1RM estimado cuentan como estancamiento.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scale className="size-5 text-brand" />
                Tu rutina en general
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {mejoras.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {sesiones.filter((s) => s.fecha >= hace28).length < 3
                    ? "Con al menos 3 entrenos en las últimas 4 semanas podré analizar tu rutina."
                    : "Todo en orden: volumen, frecuencia y equilibrio dentro de lo razonable. ¡Sigue así!"}
                </p>
              ) : (
                mejoras.map((m, i) => <TarjetaConsejo key={i} {...ESTILO_MEJORA[m.tipo]} titulo={m.titulo} detalle={m.detalle} />)
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}
