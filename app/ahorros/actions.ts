"use server";

import { revalidatePath } from "next/cache";

import { nombreMes, type MesAhorro, type MesAhorroInput } from "@/lib/ahorros";
import {
  eliminarMesAhorro,
  guardarMesAhorro,
  importarMesesAhorro,
  type ResumenImportacionAhorro,
} from "@/lib/ahorros-data";
import { requireSession } from "@/lib/auth-session";
import { mensajeDeError, type ActionResult } from "@/lib/errores-accion";
import { log, medir } from "@/lib/logger";

function revalidarAhorros() {
  revalidatePath("/ahorros");
  revalidatePath("/ahorros/estadisticas");
  revalidatePath("/ahorros/importar-exportar");
}

function idValido(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length < 100;
}

const MENSAJES = {
  noExiste: "Ese mes ya no existe.",
  duplicado: "Ya hay un registro para ese mes. Edítalo en lugar de crear otro.",
};

export async function guardarMesAhorroAction(
  input: MesAhorroInput,
  id?: string,
): Promise<ActionResult<MesAhorro>> {
  try {
    await requireSession();
    if (id !== undefined && !idValido(id)) {
      return { ok: false, message: "Identificador de mes no válido." };
    }
    const mes = await medir("bd.guardarMesAhorro", () => guardarMesAhorro(input, id), {
      anio: input?.anio,
      mes: input?.mes,
      id,
    });
    revalidarAhorros();
    log.info(id ? "ahorro.actualizado" : "ahorro.creado", { id: mes.id, anio: mes.anio, mes: mes.mes });
    return { ok: true, data: mes };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "guardarMesAhorro", MENSAJES) };
  }
}

export async function eliminarMesAhorroAction(id: string): Promise<ActionResult> {
  try {
    await requireSession();
    if (!idValido(id)) return { ok: false, message: "Identificador de mes no válido." };
    const mes = await medir("bd.eliminarMesAhorro", () => eliminarMesAhorro(id), { id });
    revalidarAhorros();
    log.info("ahorro.eliminado", { id, periodo: `${nombreMes(mes.mes)} ${mes.anio}` });
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "eliminarMesAhorro", MENSAJES) };
  }
}

export async function importarMesesAhorroAction(
  meses: MesAhorroInput[],
  sobrescribir: boolean,
): Promise<ActionResult<ResumenImportacionAhorro>> {
  try {
    await requireSession();
    if (!Array.isArray(meses)) return { ok: false, message: "Datos de importación no válidos." };
    const resumen = await medir(
      "bd.importarMesesAhorro",
      () => importarMesesAhorro(meses, sobrescribir === true),
      { filas: meses.length, sobrescribir },
    );
    revalidarAhorros();
    log.info("ahorro.importacion.ok", { filas: meses.length, ...resumen });
    return { ok: true, data: resumen };
  } catch (error) {
    return { ok: false, message: mensajeDeError(error, "importarMesesAhorro", MENSAJES) };
  }
}
