import type { NextRequest } from "next/server";

import { haySesionValida } from "@/lib/auth-session";
import { obtenerImagen } from "@/lib/gym-data";
import { log } from "@/lib/logger";

// La URL lleva ?v=<fecha de subida>, asi que cada version se puede cachear indefinidamente.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/gym/imagen/[id]">) {
  if (!(await haySesionValida())) return new Response("No autorizado", { status: 401 });
  const { id } = await ctx.params;
  try {
    const imagen = await obtenerImagen(id);
    if (!imagen) return new Response("No encontrada", { status: 404 });
    return new Response(Buffer.from(imagen.datos), {
      headers: {
        "Content-Type": imagen.tipo,
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    log.error("gym.imagen.fallo", { id, error });
    return new Response("Error", { status: 500 });
  }
}
