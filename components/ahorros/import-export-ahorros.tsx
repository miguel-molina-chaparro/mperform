"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { format } from "date-fns";
import { CheckCircle2, Download, FileSpreadsheet, Hand, Upload } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";

import { importarMesesAhorroAction } from "@/app/ahorros/actions";
import { euros } from "@/components/ahorros/categorias";
import { PageHeader } from "@/components/page-header";
import { Cifra } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { construirLibroAhorros } from "@/lib/ahorros-excel";
import {
  CABECERAS_EXCEL,
  nombreMes,
  ordenMes,
  ordenarMeses,
  parsearExcelAhorros,
  validarCabecerasAhorro,
  type MesAhorro,
  type ResultadoImportacionAhorro,
} from "@/lib/ahorros";
import type { ResumenImportacionAhorro } from "@/lib/ahorros-data";
import { reportarErrorCliente } from "@/lib/reportar-error-cliente";

export function ImportExportAhorros({ meses }: { meses: MesAhorro[] }) {
  const [resultado, setResultado] = useState<ResultadoImportacionAhorro | null>(null);
  const [archivo, setArchivo] = useState("");
  const [sobrescribir, setSobrescribir] = useState(false);
  const [resumen, setResumen] = useState<ResumenImportacionAhorro | null>(null);
  const [importando, setImportando] = useState(false);
  const router = useRouter();

  const existentes = useMemo(() => new Set(meses.map((m) => ordenMes(m.anio, m.mes))), [meses]);
  const yaEnBd = resultado ? resultado.meses.filter((m) => existentes.has(ordenMes(m.anio, m.mes))).length : 0;
  const ordenados = ordenarMeses(meses);
  const primero = ordenados[0];
  const ultimo = ordenados.at(-1);

  const leerArchivo = async (file: File) => {
    try {
      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        toast.error("Solo se aceptan archivos .xlsx");
        return;
      }
      setArchivo(file.name);
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const nombreHoja = wb.SheetNames.find((nombre) => wb.Sheets[nombre]?.["!ref"]);
      if (!nombreHoja) {
        toast.error("El archivo no tiene ninguna hoja con datos");
        return;
      }
      const filas = XLSX.utils.sheet_to_json(wb.Sheets[nombreHoja], {
        header: 1,
        raw: true,
        defval: null,
      }) as unknown[][];

      const errores = validarCabecerasAhorro(filas[0]);
      if (errores.length > 0) {
        toast.error("Cabeceras no reconocidas", { description: errores.slice(0, 3).join(" · ") });
        return;
      }

      const r = parsearExcelAhorros(filas);
      setResultado(r);
      setResumen(null);
      toast.success(`Archivo leído: ${r.meses.length} meses con datos`);
    } catch (error) {
      reportarErrorCliente("ahorro.importacion.leer_excel", error, { archivo: file.name });
      toast.error("Error leyendo el archivo Excel");
    }
  };

  const importar = async () => {
    if (!resultado || resultado.meses.length === 0) return;
    setImportando(true);
    try {
      const r = await importarMesesAhorroAction(resultado.meses, sobrescribir);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setResumen(r.data);
      toast.success("Importación completada");
      router.refresh();
    } catch (error) {
      reportarErrorCliente("accion.importarMesesAhorro", error, { filas: resultado.meses.length });
      toast.error("No se pudo completar la importación");
    } finally {
      setImportando(false);
    }
  };

  const exportar = () => {
    const archivoSalida = `ahorros-${format(new Date(), "yyyy-MM-dd")}.xlsx`;
    XLSX.writeFile(construirLibroAhorros(meses), archivoSalida);
    toast.success(`Exportación lista: ${archivoSalida}`);
  };

  return (
    <main className="container mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-6">
      <PageHeader
        icon={FileSpreadsheet}
        title="Importar / Exportar"
        description="Carga tu Excel de ahorros o descárgalo con el mismo formato."
      />

      <section className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Upload className="size-5 text-brand" />
              Importar desde Excel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <label className="group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[color-mix(in_oklch,var(--brand),transparent_60%)] bg-[color-mix(in_oklch,var(--brand),transparent_94%)] px-6 py-10 text-center transition-colors hover:border-brand hover:bg-[color-mix(in_oklch,var(--brand),transparent_88%)]">
              <span className="bg-brand-gradient grid size-14 place-items-center rounded-2xl text-white shadow-[0_10px_24px_-10px_var(--brand)] transition-transform group-hover:scale-105">
                <FileSpreadsheet className="size-7" />
              </span>
              <span className="font-medium">{archivo || "Pulsa para elegir tu Ahorros.xlsx"}</span>
              <span className="text-xs text-muted-foreground">
                Columnas {CABECERAS_EXCEL.slice(0, 2).join(", ")}, gastos, Ingresos y Ahorro (A-P)
              </span>
              <input
                type="file"
                accept=".xlsx"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) leerArchivo(file);
                  event.target.value = "";
                }}
              />
            </label>

            {resultado ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Cifra label="Meses válidos" valor={resultado.meses.length} color="var(--success)" />
                  <Cifra label="Inválidos" valor={resultado.invalidas} color="var(--destructive)" />
                  <Cifra label="Repetidos" valor={resultado.duplicadas} color="var(--warning)" />
                  <Cifra label="Ya en la web" valor={yaEnBd} color="var(--brand-3)" />
                </div>
                {resultado.vacias > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Se ignoran {resultado.vacias} meses vacíos (huecos para meses futuros).
                  </p>
                ) : null}
                <label className="flex items-center gap-3 rounded-xl border p-3 text-sm">
                  <Switch checked={sobrescribir} onCheckedChange={(v) => setSobrescribir(Boolean(v))} />
                  Sobrescribir los meses que ya están en la web
                </label>
                <Button
                  size="lg"
                  className="h-10 w-full"
                  onClick={importar}
                  disabled={resultado.meses.length === 0 || importando}
                >
                  <Upload className="size-4" />
                  {importando ? "Importando..." : `Importar ${resultado.meses.length} meses`}
                </Button>
              </div>
            ) : null}

            {resumen ? (
              <div className="space-y-3 rounded-xl border border-success/40 bg-success/10 p-4">
                <p className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="size-4 text-success" />
                  Importación completada
                </p>
                <div className="grid grid-cols-3 gap-3">
                  <Cifra label="Nuevos" valor={resumen.creados} color="var(--success)" />
                  <Cifra label="Actualizados" valor={resumen.actualizados} color="var(--brand)" />
                  <Cifra label="Omitidos" valor={resumen.omitidos} color="var(--warning)" />
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Download className="size-5 text-brand" />
              Exportar a Excel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Genera un .xlsx con las mismas columnas que tu Excel: años agrupados, fórmulas de Gastos y Ahorro, y
              acumulados trimestrales y semestrales.
            </p>
            {primero && ultimo ? (
              <div className="rounded-xl border bg-muted/40 p-3 text-sm">
                <p>
                  <b>{meses.length}</b> meses, de {nombreMes(primero.mes).toLowerCase()} {primero.anio} a{" "}
                  {nombreMes(ultimo.mes).toLowerCase()} {ultimo.anio}.
                </p>
              </div>
            ) : (
              <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
                Aún no tienes meses guardados. Importa tu Excel o añade meses desde la pestaña Meses.
              </p>
            )}
            <Button size="lg" className="h-10 w-full" onClick={exportar} disabled={meses.length === 0}>
              <Download className="size-4" />
              Exportar {meses.length} meses
            </Button>
          </CardContent>
        </Card>
      </section>

      {resultado && resultado.filas.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Vista previa de importación</h2>
          <div className="max-h-[480px] overflow-auto rounded-2xl border bg-card backdrop-blur">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/90 backdrop-blur">
                <TableRow>
                  <TableHead>Fila</TableHead>
                  <TableHead>Mes</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Ahorro en Excel</TableHead>
                  <TableHead className="text-right">Ingresos − Gastos</TableHead>
                  <TableHead>Notas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resultado.filas.map((fila) => (
                  <TableRow key={fila.fila}>
                    <TableCell className="tabular-nums">{fila.fila}</TableCell>
                    <TableCell className="font-medium">
                      {fila.mes ? `${nombreMes(fila.mes)} ${fila.anio ?? ""}` : "—"}
                    </TableCell>
                    <TableCell>
                      {fila.estado === "valida" ? (
                        existentes.has(ordenMes(fila.anio ?? 0, fila.mes ?? 0)) ? (
                          <Badge variant="secondary">Ya existe</Badge>
                        ) : (
                          <Badge>Nuevo</Badge>
                        )
                      ) : fila.estado === "duplicada" ? (
                        <Badge variant="outline">Repetido</Badge>
                      ) : (
                        <Badge variant="destructive">Inválido</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fila.ahorroExcel === undefined ? "—" : euros(fila.ahorroExcel)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fila.ahorroCalculado === undefined ? "—" : euros(fila.ahorroCalculado)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {fila.motivo ??
                        (fila.manual ? (
                          <span className="inline-flex items-center gap-1">
                            <Hand className="size-3.5" />
                            Se guarda el ahorro del Excel
                          </span>
                        ) : null)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      ) : null}
    </main>
  );
}
