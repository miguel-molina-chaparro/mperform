"use client";

import { useMemo, useState } from "react";
import { Award, LineChart as LineChartIcon, Percent, PiggyBank, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";

import { CATEGORIAS, euros, eurosCortos, tonoAhorro } from "@/components/ahorros/categorias";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CATEGORIAS_GASTO,
  calcularAhorro,
  gastosPorCategoria,
  nombreMes,
  ordenMes,
  ordenarMeses,
  resumenAnual,
  serieMensual,
  tasaAhorro,
  type MesAhorro,
} from "@/lib/ahorros";
import { cn } from "@/lib/utils";

const COLORES = {
  ingresos: "var(--brand-2)",
  gastos: "var(--chart-2)",
  ahorro: "var(--brand)",
};

const formatoEje = (valor: number) => eurosCortos(valor).replace(/\s?€/, "");

/** "12"/"24": ultimos N meses desde el mas reciente registrado; "todo"; o un año concreto. */
function filtrarRango(meses: MesAhorro[], rango: string): MesAhorro[] {
  if (rango === "todo") return meses;
  if (rango === "12" || rango === "24") {
    const ultimo = ordenarMeses(meses, "desc")[0];
    if (!ultimo) return [];
    const desde = ordenMes(ultimo.anio, ultimo.mes) - Number(rango) + 1;
    return meses.filter((m) => ordenMes(m.anio, m.mes) >= desde);
  }
  return meses.filter((m) => String(m.anio) === rango);
}

export function AnalisisAhorroDashboard({ meses }: { meses: MesAhorro[] }) {
  const anios = useMemo(() => Array.from(new Set(meses.map((m) => m.anio))).sort((a, b) => b - a), [meses]);
  const opciones = useMemo(
    () => [
      { value: "12", label: "Últimos 12 meses" },
      { value: "24", label: "Últimos 24 meses" },
      { value: "todo", label: "Todo el histórico" },
      ...anios.map((a) => ({ value: String(a), label: `Año ${a}` })),
    ],
    [anios],
  );
  const [rango, setRango] = useState("12");

  const filtrados = useMemo(() => filtrarRango(meses, rango), [meses, rango]);

  const serie = useMemo(() => {
    const claves = new Set(filtrados.map((m) => ordenMes(m.anio, m.mes)));
    return serieMensual(meses).filter((p) => claves.has(ordenMes(p.anio, p.mes)));
  }, [meses, filtrados]);

  const kpis = useMemo(() => {
    const ahorro = serie.reduce((s, p) => s + p.ahorro, 0);
    const ingresos = serie.reduce((s, p) => s + p.ingresos, 0);
    const mejor = [...filtrados].sort((a, b) => calcularAhorro(b) - calcularAhorro(a))[0];
    return {
      ahorro,
      media: serie.length ? ahorro / serie.length : 0,
      tasa: tasaAhorro(ahorro, ingresos),
      mejor,
    };
  }, [serie, filtrados]);

  const categorias = useMemo(
    () =>
      gastosPorCategoria(filtrados)
        .map((c) => ({ ...c, color: CATEGORIAS.find((m) => m.key === c.key)!.color }))
        .filter((c) => c.total !== 0)
        .sort((a, b) => b.media - a.media),
    [filtrados],
  );

  const apilado = useMemo(
    () =>
      ordenarMeses(filtrados)
        .filter((m) => CATEGORIAS_GASTO.some((c) => m[c.key] !== null))
        .map((m) => ({
          etiqueta: serie.find((p) => p.anio === m.anio && p.mes === m.mes)?.etiqueta ?? "",
          ...Object.fromEntries(CATEGORIAS_GASTO.map((c) => [c.key, m[c.key] ?? 0])),
        })),
    [filtrados, serie],
  );

  const anual = useMemo(() => resumenAnual(meses), [meses]);
  const configCategorias = Object.fromEntries(CATEGORIAS.map((c) => [c.key, { label: c.label, color: c.color }]));

  return (
    <main className="container mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader icon={LineChartIcon} title="Análisis" description={`${filtrados.length} meses en el rango seleccionado`}>
        <Select items={opciones} value={rango} onValueChange={(v) => setRango(String(v))}>
          <SelectTrigger className="w-56 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {opciones.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={PiggyBank} label="Ahorro en el rango" color="var(--brand)">
          <span className={tonoAhorro(kpis.ahorro)}>{euros(kpis.ahorro)}</span>
        </StatCard>
        <StatCard icon={TrendingUp} label="Media mensual" color="var(--brand-2)">
          {euros(kpis.media)}
        </StatCard>
        <StatCard icon={Percent} label="Tasa de ahorro" color="var(--brand-3)">
          {kpis.tasa === null ? "—" : `${(kpis.tasa * 100).toFixed(1)} %`}
        </StatCard>
        <StatCard icon={Award} label="Mejor mes" color="var(--success)">
          {kpis.mejor ? euros(calcularAhorro(kpis.mejor)) : "—"}
          {kpis.mejor ? (
            <p className="font-sans text-xs font-normal text-muted-foreground">
              {nombreMes(kpis.mejor.mes)} {kpis.mejor.anio}
            </p>
          ) : null}
        </StatCard>
      </div>

      <Tabs defaultValue="evolucion">
        <TabsList className="w-full justify-start overflow-auto rounded-xl bg-card/70 p-1 backdrop-blur">
          <TabsTrigger value="evolucion">Evolución</TabsTrigger>
          <TabsTrigger value="gastos">Gastos</TabsTrigger>
          <TabsTrigger value="anios">Por años</TabsTrigger>
        </TabsList>

        <TabsContent value="evolucion" className="grid gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Ingresos, gastos y ahorro por mes</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer
                className="aspect-auto h-80"
                config={{
                  ingresos: { label: "Ingresos", color: COLORES.ingresos },
                  gastos: { label: "Gastos", color: COLORES.gastos },
                  ahorro: { label: "Ahorro", color: COLORES.ahorro },
                }}
              >
                <ComposedChart data={serie}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="etiqueta" tickLine={false} minTickGap={16} />
                  <YAxis tickFormatter={formatoEje} width={56} />
                  <ReferenceLine y={0} stroke="var(--border)" />
                  <ChartTooltip content={<ChartTooltipContent formatValue={euros} />} />
                  <Bar dataKey="ingresos" fill="var(--color-ingresos)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="gastos" fill="var(--color-gastos)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  <Line
                    type="monotone"
                    dataKey="ahorro"
                    stroke="var(--color-ahorro)"
                    strokeWidth={2.5}
                    dot={{ r: 2.5, fill: "var(--color-ahorro)" }}
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                </ComposedChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ahorro acumulado</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={{ acumulado: { label: "Acumulado", color: COLORES.ahorro } }}>
                <AreaChart data={serie}>
                  <defs>
                    <linearGradient id="relleno-acumulado" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-acumulado)" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="var(--color-acumulado)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="etiqueta" tickLine={false} minTickGap={24} />
                  <YAxis tickFormatter={formatoEje} width={64} />
                  <ChartTooltip content={<ChartTooltipContent formatValue={euros} />} />
                  <Area
                    type="monotone"
                    dataKey="acumulado"
                    stroke="var(--color-acumulado)"
                    strokeWidth={2.5}
                    fill="url(#relleno-acumulado)"
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ahorro de cada mes</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={{ ahorro: { label: "Ahorro", color: COLORES.ahorro } }}>
                <BarChart data={serie}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="etiqueta" tickLine={false} minTickGap={24} />
                  <YAxis tickFormatter={formatoEje} width={56} />
                  <ReferenceLine y={0} stroke="var(--border)" />
                  <ChartTooltip content={<ChartTooltipContent formatValue={euros} />} />
                  <Bar dataKey="ahorro" radius={[6, 6, 0, 0]} maxBarSize={28}>
                    {serie.map((p) => (
                      <Cell key={p.clave} fill={p.ahorro >= 0 ? "var(--color-ahorro)" : "var(--destructive)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gastos" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Gasto medio mensual por categoría</CardTitle>
            </CardHeader>
            <CardContent>
              {categorias.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No hay meses con desglose de gastos en este rango.
                </p>
              ) : (
                <ChartContainer className="aspect-auto h-80" config={{ media: { label: "Media mensual" } }}>
                  <BarChart data={categorias} layout="vertical" margin={{ left: 8 }}>
                    <CartesianGrid horizontal={false} />
                    <XAxis type="number" tickFormatter={formatoEje} />
                    <YAxis type="category" dataKey="label" width={84} tickLine={false} />
                    <ChartTooltip content={<ChartTooltipContent formatValue={euros} />} />
                    <Bar dataKey="media" radius={[0, 6, 6, 0]} maxBarSize={20}>
                      {categorias.map((c) => (
                        <Cell key={c.key} fill={c.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Totales del rango</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {categorias.map((c) => {
                const meta = CATEGORIAS.find((m) => m.key === c.key)!;
                const Icon = meta.icon;
                const maximo = Math.max(...categorias.map((x) => Math.abs(x.total)));
                return (
                  <div key={c.key} className="flex items-center gap-3">
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-lg text-white"
                      style={{ backgroundColor: c.color }}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex justify-between gap-2 text-sm">
                        <span className="font-medium">{c.label}</span>
                        <span className="tabular-nums">{euros(c.total)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${(Math.abs(c.total) / maximo) * 100}%`, backgroundColor: c.color }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Desglose de gastos por mes</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer className="aspect-auto h-96" config={configCategorias}>
                <BarChart data={apilado} stackOffset="sign">
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="etiqueta" tickLine={false} minTickGap={16} />
                  <YAxis tickFormatter={formatoEje} width={56} />
                  <ChartTooltip content={<ChartTooltipContent formatValue={euros} />} />
                  {CATEGORIAS.map((c) => (
                    <Bar key={c.key} dataKey={c.key} stackId="gastos" fill={c.color} maxBarSize={28} />
                  ))}
                  <ChartLegend content={<ChartLegendContent />} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="anios" className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Resumen por años</CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer
                className="aspect-auto h-80"
                config={{
                  ingresos: { label: "Ingresos", color: COLORES.ingresos },
                  gastos: { label: "Gastos", color: COLORES.gastos },
                  ahorro: { label: "Ahorro", color: COLORES.ahorro },
                }}
              >
                <BarChart data={anual}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="anio" tickLine={false} />
                  <YAxis tickFormatter={formatoEje} width={64} />
                  <ChartTooltip content={<ChartTooltipContent formatValue={euros} />} />
                  <Bar dataKey="ingresos" fill="var(--color-ingresos)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="gastos" fill="var(--color-gastos)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="ahorro" fill="var(--color-ahorro)" radius={[6, 6, 0, 0]} />
                  <ChartLegend content={<ChartLegendContent />} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tabla anual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-auto rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Año</TableHead>
                      <TableHead className="text-right">Ingresos</TableHead>
                      <TableHead className="text-right">Gastos</TableHead>
                      <TableHead className="text-right">Ahorro</TableHead>
                      <TableHead className="text-right">Tasa</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...anual].reverse().map((fila) => {
                      const tasa = tasaAhorro(fila.ahorro, fila.ingresos);
                      return (
                        <TableRow key={fila.anio}>
                          <TableCell className="font-medium">
                            {fila.anio}
                            <span className="ml-1.5 text-xs text-muted-foreground">({fila.meses} m)</span>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{eurosCortos(fila.ingresos)}</TableCell>
                          <TableCell className="text-right tabular-nums">{eurosCortos(fila.gastos)}</TableCell>
                          <TableCell className={cn("text-right font-semibold tabular-nums", tonoAhorro(fila.ahorro))}>
                            {eurosCortos(fila.ahorro)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {tasa === null ? "—" : `${(tasa * 100).toFixed(0)} %`}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Los meses antiguos con ahorro fijado a mano cuentan su ahorro aunque no tengan desglose de gastos.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}
