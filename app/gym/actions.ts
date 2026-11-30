"use server";

import { revalidatePath } from "next/cache";

import { requireSession } from "@/lib/auth-session";
import { mensajeDeError, type ActionResult } from "@/lib/errores-accion";
import type { Ejercicio, Sesion, SesionInput } from "@/lib/gym";
import {
  eliminarEjercicio,
  eliminarSesion,
  guardarEjercicio,
  guardarImagen,
  guardarSesion,
  quitarImagen,
} from "@/lib/gym-data";
import { log, medir } from "@/lib/logger";

type EjercicioInput = Pick<Ejercicio, "nombre" | "grupos" | "medida" | "descripcion">;

function revalidarGym() {
  revalidatePath("/gym");
  revalidatePath("/gym/ejercicios");
  revalidatePath("/gym/progreso");
}

function idValido(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length < 100;
}

const MENSAJES_EJERCICIO = {
  noExiste: "Ese ejercicio ya no existe.",
  duplicado: "Ya existe un ejercicio con ese nombre.",
};
const MENSAJES_SESION = { noExiste: "Ese entreno ya no existe." };

export async function guardarEjercicioAction(input: EjercicioInput, id?: string): Promise<ActionResult<Ejercicio>> {
  try {
    await requireSession();
    if (id !== undefined && !idValido(id)) return { ok: false, message: "Identificador no válido." };
    const ejercicio = await medir("bd.guardarEjercicio", () => guardarEjercicio(input, id), { id });
    revalidarGym();
    log.info(id ? "gym.ejercicio.actualizado" : "gym.ejercicio.creado", { id: ejercicio.id, nombre: ejercicio.nombre });
    return { ok: true, data: ejercicio };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "guardarEjercicio", MENSAJES_EJERCICIO) };
  }
}

export async function eliminarEjercicioAction(id: string): Promise<ActionResult> {
  try {
    await requireSession();
    if (!idValido(id)) return { ok: false, message: "Identificador no válido." };
    const ejercicio = await medir("bd.eliminarEjercicio", () => eliminarEjercicio(id), { id });
    revalidarGym();
    log.info("gym.ejercicio.eliminado", { id, nombre: ejercicio.nombre });
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "eliminarEjercicio", MENSAJES_EJERCICIO) };
  }
}

export async function subirImagenEjercicioAction(id: string, formData: FormData): Promise<ActionResult<Ejercicio>> {
  try {
    await requireSession();
    if (!idValido(id)) return { ok: false, message: "Identificador no válido." };
    const archivo = formData.get("imagen");
    if (!(archivo instanceof File)) return { ok: false, message: "No se ha recibido ninguna imagen." };
    const ejercicio = await medir("bd.guardarImagenEjercicio", () => guardarImagen(id, archivo), {
      id,
      bytes: archivo.size,
    });
    revalidarGym();
    log.info("gym.imagen.subida", { id, bytes: archivo.size, tipo: archivo.type });
    return { ok: true, data: ejercicio };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "subirImagenEjercicio", MENSAJES_EJERCICIO) };
  }
}

export async function quitarImagenEjercicioAction(id: string): Promise<ActionResult<Ejercicio>> {
  try {
    await requireSession();
    if (!idValido(id)) return { ok: false, message: "Identificador no válido." };
    const ejercicio = await medir("bd.quitarImagenEjercicio", () => quitarImagen(id), { id });
    revalidarGym();
    log.info("gym.imagen.quitada", { id });
    return { ok: true, data: ejercicio };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "quitarImagenEjercicio", MENSAJES_EJERCICIO) };
  }
}

export async function guardarSesionAction(input: SesionInput, id?: string): Promise<ActionResult<Sesion>> {
  try {
    await requireSession();
    if (id !== undefined && !idValido(id)) return { ok: false, message: "Identificador no válido." };
    const sesion = await medir("bd.guardarSesionGym", () => guardarSesion(input, id), { id, fecha: input?.fecha });
    revalidarGym();
    log.info(id ? "gym.entreno.actualizado" : "gym.entreno.creado", {
      id: sesion.id,
      fecha: sesion.fecha,
      ejercicios: sesion.ejercicios.length,
    });
    return { ok: true, data: sesion };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "guardarSesionGym", MENSAJES_SESION) };
  }
}

export async function eliminarSesionAction(id: string): Promise<ActionResult> {
  try {
    await requireSession();
    if (!idValido(id)) return { ok: false, message: "Identificador no válido." };
    await medir("bd.eliminarSesionGym", () => eliminarSesion(id), { id });
    revalidarGym();
    log.info("gym.entreno.eliminado", { id });
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "eliminarSesionGym", MENSAJES_SESION) };
  }
}
