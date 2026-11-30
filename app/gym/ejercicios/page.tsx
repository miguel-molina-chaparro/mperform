import { CatalogoDashboard } from "@/components/gym/catalogo-dashboard";
import { contarUsos, obtenerCatalogo } from "@/lib/gym-data";

export default async function EjerciciosPage() {
  const [catalogo, usos] = await Promise.all([obtenerCatalogo(), contarUsos()]);
  return <CatalogoDashboard catalogo={catalogo} usos={usos} />;
}
