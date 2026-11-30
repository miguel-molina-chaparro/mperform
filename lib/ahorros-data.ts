import "server-only";

import type { SavingsMonth } from "@prisma/client";
import { connection } from "next/server";
import { z } from "zod";

import {
  CATEGORIAS_GASTO,
  ordenMes,
  redondearEuros,
  type CategoriaGasto,
  type ImportesMes,
  type MesAhorro,
} from "@/lib/ahorros";
import { medir } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

const importe = z
  .number()
  .finite("Importe no válido")
  .min(-10_000_000, "Importe demasiado pequeño")
  .max(10_000_000, "Importe demasiado grande")
  .nullable()
  .transform((valor) => (valor === null ? null : redondearEuros(valor)));

const camposImporte = Object.fromEntries(
  [...CATEGORIAS_GASTO.map((c) => c.key), "ingresos", "ahorroManual"].map((campo) => [campo, importe]),
) as Record<keyof ImportesMes, typeof importe>;

export const mesAhorroSchema = z
  .object({
    anio: z.number().int().min(1990, "Año no válido").max(2100, "Año no válido"),
    mes: z.number().int().min(1, "Mes no válido").max(12, "Mes no válido"),
    ...camposImporte,
  })
  .strict();

function aMesAhorro(fila: SavingsMonth): MesAhorro {
  return {
    id: fila.id,
    anio: fila.anio,
    mes: fila.mes,
    ...(Object.fromEntries(CATEGORIAS_GASTO.map((c) => [c.key, fila[c.key]])) as Record<
      CategoriaGasto,
      number | null
    >),
    ingresos: fila.ingresos,
    ahorroManual: fila.ahorroManual,
  };
}

export async function obtenerMesesAhorro(): Promise<MesAhorro[]> {
  await connection();
  const filas = await medir("bd.obtenerMesesAhorro", () =>
    prisma.savingsMonth.findMany({ orderBy: [{ anio: "desc" }, { mes: "desc" }] }),
  );
  return filas.map(aMesAhorro);
}

/** Con `id` actualiza ese mes (puede cambiar de año/mes); sin `id` lo crea. */
export async function guardarMesAhorro(datos: unknown, id?: string): Promise<MesAhorro> {
  const valores = mesAhorroSchema.parse(datos);
  const fila = id
    ? await prisma.savingsMonth.update({ where: { id }, data: valores })
    : await prisma.savingsMonth.create({ data: valores });
  return aMesAhorro(fila);
}

export async function eliminarMesAhorro(id: string): Promise<MesAhorro> {
  return aMesAhorro(await prisma.savingsMonth.delete({ where: { id } }));
}

export type ResumenImportacionAhorro = {
  creados: number;
  actualizados: number;
  omitidos: number;
};

/** Crea los meses nuevos y, si `sobrescribir`, reemplaza los que ya existen. */
export async function importarMesesAhorro(
  filas: unknown[],
  sobrescribir: boolean,
): Promise<ResumenImportacionAhorro> {
  const meses = z.array(mesAhorroSchema).max(2000, "Demasiadas filas").parse(filas);
  const existentes = await prisma.savingsMonth.findMany({ select: { id: true, anio: true, mes: true } });
  const idPorMes = new Map(existentes.map((m) => [ordenMes(m.anio, m.mes), m.id]));

  const nuevos = meses.filter((m) => !idPorMes.has(ordenMes(m.anio, m.mes)));
  const repetidos = meses.filter((m) => idPorMes.has(ordenMes(m.anio, m.mes)));

  await prisma.$transaction([
    prisma.savingsMonth.createMany({ data: nuevos, skipDuplicates: true }),
    ...(sobrescribir
      ? repetidos.map((m) =>
          prisma.savingsMonth.update({ where: { id: idPorMes.get(ordenMes(m.anio, m.mes))! }, data: m }),
        )
      : []),
  ]);

  return {
    creados: nuevos.length,
    actualizados: sobrescribir ? repetidos.length : 0,
    omitidos: sobrescribir ? 0 : repetidos.length,
  };
}
