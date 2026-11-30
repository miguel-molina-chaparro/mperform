const LADO_MAXIMO = 800;
const BYTES_OBJETIVO = 850 * 1024;

/**
 * Reduce la imagen a 800 px de lado y la pasa a WebP en el navegador, para que quepa
 * en el limite de 1 MB de las Server Actions y no llene la base de datos.
 */
export async function comprimirImagen(archivo: File): Promise<File> {
  const bitmap = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("El navegador no permite procesar imágenes");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Safari no codifica WebP desde canvas (devuelve PNG): en ese caso se usa JPEG.
  const base = archivo.name.replace(/\.[^.]+$/, "");
  for (const [tipo, extension] of [
    ["image/webp", "webp"],
    ["image/jpeg", "jpg"],
  ] as const) {
    for (const calidad of [0.85, 0.7, 0.55]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, tipo, calidad));
      if (!blob || blob.type !== tipo) break;
      if (blob.size <= BYTES_OBJETIVO) return new File([blob], `${base}.${extension}`, { type: tipo });
    }
  }
  throw new Error("La imagen sigue siendo demasiado grande tras comprimirla");
}

export function formDataImagen(archivo: File): FormData {
  const fd = new FormData();
  fd.append("imagen", archivo);
  return fd;
}
