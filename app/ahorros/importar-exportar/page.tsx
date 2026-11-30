import { ImportExportAhorros } from "@/components/ahorros/import-export-ahorros";
import { obtenerMesesAhorro } from "@/lib/ahorros-data";

export default async function ImportarExportarAhorrosPage() {
  const meses = await obtenerMesesAhorro();
  return <ImportExportAhorros meses={meses} />;
}
