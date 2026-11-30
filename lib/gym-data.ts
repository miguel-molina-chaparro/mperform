import "server-only";

import type { Prisma } from "@prisma/client";
import { connection } from "next/server";
import { z } from "zod";

import { ErrorUsuario } from "@/lib/errores-accion";
import { normalizarFechaAUTC } from "@/lib/fechas";
import { CLAVES_GRUPO, serieVacia, type Ejercicio, type Medida, type Sesion } from "@/lib/gym";
import { medir } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

const textoOpcional = (max: number) =>
  z
    .string()
    .max(max, `Máximo ${max} caracteres`)
    .nullable()
    .transform((t) => (t === null || t.trim() === "" ? null : t.trim()));

export const ejercicioSchema = z
  .object({
    nombre: z
      .string()
      .transform((t) => t.trim().replace(/\s+/g, " "))
      .pipe(z.string().min(2, "El nombre es demasiado corto").max(120, "El nombre es demasiado largo")),
    grupos: z
      .array(z.enum(CLAVES_GRUPO as [string, ...string[]]))
      .min(1, "Elige al menos un grupo muscular")
      .max(4, "Como mucho 4 grupos")
      .transform((g) => Array.from(new Set(g))),
    medida: z.enum(["fuerza", "tiempo", "cardio"]),
    descripcion: textoOpcional(2000),
  })
  .strict();

const numero = (max: number, entero = false) =>
  (entero ? z.number().int("Debe ser un número entero") : z.number().finite())
    .min(0, "No puede ser negativo")
    .max(max, `Máximo ${max}`)
    .nullable();

const serieSchema = z
  .object({
    reps: numero(1000, true),
    peso: numero(1000),
    segundos: numero(86_400, true),
    distancia: numero(1000),
  })
  .strict();

export const sesionSchema = z
  .object({
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
    notas: textoOpcional(2000),
    ejercicios: z
      .array(
        z
          .object({
            ejercicioId: z.string().min(1).max(100),
            notas: textoOpcional(500),
            series: z.array(serieSchema).max(30, "Como mucho 30 series por ejercicio"),
          })
          .strict(),
      )
      .max(40, "Como mucho 40 ejercicios por entreno"),
  })
  .strict()
  .transform((s) => ({
    ...s,
    ejercicios: s.ejercicios
      .map((e) => ({ ...e, series: e.series.filter((serie) => !serieVacia(serie)) }))
      .filter((e) => e.series.length > 0),
  }))
  .refine((s) => s.ejercicios.length > 0, "Añade al menos un ejercicio con alguna serie");

const conImagen = { imagen: { select: { updatedAt: true } } } satisfies Prisma.GymExerciseInclude;

function aEjercicio(fila: Prisma.GymExerciseGetPayload<{ include: typeof conImagen }>): Ejercicio {
  return {
    id: fila.id,
    nombre: fila.nombre,
    grupos: fila.grupos,
    medida: fila.medida as Medida,
    descripcion: fila.descripcion,
    imagenUrl: fila.imagen ? `/api/gym/imagen/${fila.id}?v=${fila.imagen.updatedAt.getTime()}` : null,
  };
}

const conDetalle = {
  ejercicios: {
    orderBy: { orden: "asc" },
    include: { series: { orderBy: { orden: "asc" } } },
  },
} satisfies Prisma.GymSessionInclude;

function aSesion(fila: Prisma.GymSessionGetPayload<{ include: typeof conDetalle }>): Sesion {
  return {
    id: fila.id,
    fecha: fila.fecha.toISOString().slice(0, 10),
    notas: fila.notas,
    ejercicios: fila.ejercicios.map((e) => ({
      ejercicioId: e.exerciseId,
      notas: e.notas,
      series: e.series.map((s) => ({ reps: s.reps, peso: s.peso, segundos: s.segundos, distancia: s.distancia })),
    })),
  };
}

export async function obtenerCatalogo(): Promise<Ejercicio[]> {
  await connection();
  const filas = await medir("bd.obtenerCatalogoGym", () =>
    prisma.gymExercise.findMany({ include: conImagen, orderBy: { nombre: "asc" } }),
  );
  return filas.map(aEjercicio);
}

export async function obtenerSesiones(): Promise<Sesion[]> {
  await connection();
  const filas = await medir("bd.obtenerSesionesGym", () =>
    prisma.gymSession.findMany({ include: conDetalle, orderBy: [{ fecha: "desc" }, { createdAt: "desc" }] }),
  );
  return filas.map(aSesion);
}

/** Numero de entrenos en los que aparece cada ejercicio. */
export async function contarUsos(): Promise<Record<string, number>> {
  await connection();
  const filas = await medir("bd.contarUsosGym", () =>
    prisma.gymSessionExercise.groupBy({ by: ["exerciseId"], _count: { sessionId: true } }),
  );
  return Object.fromEntries(filas.map((f) => [f.exerciseId, f._count.sessionId]));
}

export async function guardarEjercicio(datos: unknown, id?: string): Promise<Ejercicio> {
  const valores = ejercicioSchema.parse(datos);
  const repetido = await prisma.gymExercise.findFirst({
    where: { nombre: { equals: valores.nombre, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) },
    select: { id: true },
  });
  if (repetido) throw new ErrorUsuario(`Ya existe un ejercicio llamado "${valores.nombre}".`);
  const fila = id
    ? await prisma.gymExercise.update({ where: { id }, data: valores, include: conImagen })
    : await prisma.gymExercise.create({ data: valores, include: conImagen });
  return aEjercicio(fila);
}

export async function eliminarEjercicio(id: string) {
  const usos = await prisma.gymSessionExercise.count({ where: { exerciseId: id } });
  if (usos > 0) {
    throw new ErrorUsuario(
      `Este ejercicio aparece en ${usos} ${usos === 1 ? "entreno" : "entrenos"}. Quítalo de ellos antes de borrarlo.`,
    );
  }
  return prisma.gymExercise.delete({ where: { id } });
}

const TIPOS_IMAGEN = ["image/webp", "image/png", "image/jpeg"];
export const MAX_BYTES_IMAGEN = 900 * 1024;

export async function guardarImagen(id: string, archivo: File): Promise<Ejercicio> {
  if (!TIPOS_IMAGEN.includes(archivo.type)) throw new ErrorUsuario("La imagen debe ser WebP, PNG o JPEG.");
  if (archivo.size > MAX_BYTES_IMAGEN) throw new ErrorUsuario("La imagen pesa demasiado (máximo 900 KB).");
  const datos = new Uint8Array(await archivo.arrayBuffer());
  await prisma.gymExerciseImage.upsert({
    where: { exerciseId: id },
    create: { exerciseId: id, datos, tipo: archivo.type },
    update: { datos, tipo: archivo.type },
  });
  return aEjercicio(await prisma.gymExercise.findUniqueOrThrow({ where: { id }, include: conImagen }));
}

export async function quitarImagen(id: string): Promise<Ejercicio> {
  await prisma.gymExerciseImage.deleteMany({ where: { exerciseId: id } });
  return aEjercicio(await prisma.gymExercise.findUniqueOrThrow({ where: { id }, include: conImagen }));
}

export async function obtenerImagen(id: string) {
  return prisma.gymExerciseImage.findUnique({ where: { exerciseId: id }, select: { datos: true, tipo: true } });
}

/** Con `id` reemplaza los ejercicios y series de ese entreno; sin `id` lo crea. */
export async function guardarSesion(datos: unknown, id?: string): Promise<Sesion> {
  const valores = sesionSchema.parse(datos);
  const ids = Array.from(new Set(valores.ejercicios.map((e) => e.ejercicioId)));
  const existentes = await prisma.gymExercise.count({ where: { id: { in: ids } } });
  if (existentes !== ids.length) throw new ErrorUsuario("Algún ejercicio ya no existe en el catálogo.");

  const ejercicios = {
    create: valores.ejercicios.map((e, orden) => ({
      exerciseId: e.ejercicioId,
      orden,
      notas: e.notas,
      series: { create: e.series.map((s, i) => ({ ...s, orden: i })) },
    })),
  };
  const base = { fecha: normalizarFechaAUTC(valores.fecha), notas: valores.notas };
  const fila = id
    ? await prisma.gymSession.update({
        where: { id },
        data: { ...base, ejercicios: { deleteMany: {}, ...ejercicios } },
        include: conDetalle,
      })
    : await prisma.gymSession.create({ data: { ...base, ejercicios }, include: conDetalle });
  return aSesion(fila);
}

export async function eliminarSesion(id: string) {
  return prisma.gymSession.delete({ where: { id } });
}
