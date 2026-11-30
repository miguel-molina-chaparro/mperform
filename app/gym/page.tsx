import { EntrenosDashboard } from "@/components/gym/entrenos-dashboard";
import { obtenerCatalogo, obtenerSesiones } from "@/lib/gym-data";

export default async function GymPage() {
  const [catalogo, sesiones] = await Promise.all([obtenerCatalogo(), obtenerSesiones()]);
  return <EntrenosDashboard catalogo={catalogo} sesiones={sesiones} />;
}
