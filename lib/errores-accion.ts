import "server-only";

import { Prisma } from "@prisma/client";
import { z } from "zod";

import { NoAutorizadoError } from "@/lib/auth-session";
import { log } from "@/lib/logger";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string };

/** Error de uso cuyo mensaje ya esta pensado para mostrarse tal cual. */
export class ErrorUsuario extends Error {}

type Mensajes = { noExiste?: string; duplicado?: string };

// En produccion Next oculta el mensaje de los errores lanzados en una Server Action,
// asi que se traducen aqui a un mensaje que el cliente pueda mostrar.
// Los errores de uso (sesion, validacion) se registran como warn; los de infraestructura como error.
export function mensajeDeError(error: unknown, contexto: string, mensajes: Mensajes = {}): string {
  const evento = `accion.${contexto}.fallo`;

  if (error instanceof NoAutorizadoError) {
    log.warn(evento, { motivo: "sin_sesion" });
    return error.message;
  }
  if (error instanceof ErrorUsuario) {
    log.warn(evento, { motivo: "uso", mensaje: error.message });
    return error.message;
  }
  if (error instanceof z.ZodError) {
    log.warn(evento, {
      motivo: "validacion",
      problemas: error.issues.map((i) => ({ campo: i.path.join("."), mensaje: i.message })),
    });
    return error.issues[0]?.message ?? "Datos no validos";
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      log.warn(evento, { motivo: "no_existe" });
      return mensajes.noExiste ?? "La entrada ya no existe.";
    }
    if (error.code === "P2002") {
      log.warn(evento, { motivo: "duplicado", campos: error.meta?.target });
      return mensajes.duplicado ?? "Ya existe un registro con esos datos.";
    }
    if (error.code === "P2021") {
      log.error(evento, {
        motivo: "faltan_migraciones",
        ayuda: "Ejecuta `npx prisma migrate deploy` contra la base de datos de este entorno.",
        error,
      });
      return "La base de datos no tiene las tablas creadas (faltan migraciones).";
    }
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    log.error(evento, { motivo: "sin_conexion_bd", error });
    return "No se pudo conectar a la base de datos.";
  }
  if (error instanceof Error && error.message === "Fecha invalida") {
    log.warn(evento, { motivo: "fecha_invalida" });
    return error.message;
  }

  log.error(evento, { motivo: "inesperado", error });
  return "Error inesperado en el servidor.";
}
