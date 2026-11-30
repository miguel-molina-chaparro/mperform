import { ProgresoDashboard } from "@/components/gym/progreso-dashboard";
import { obtenerCatalogo, obtenerSesiones } from "@/lib/gym-data";

export default async function ProgresoPage() {
  const [catalogo, sesiones] = await Promise.all([obtenerCatalogo(), obtenerSesiones()]);
  return <ProgresoDashboard catalogo={catalogo} sesiones={sesiones} />;
}
