import { MesesDashboard } from "@/components/ahorros/meses-dashboard";
import { obtenerMesesAhorro } from "@/lib/ahorros-data";

export default async function AhorrosPage() {
  const meses = await obtenerMesesAhorro();
  return <MesesDashboard meses={meses} />;
}
