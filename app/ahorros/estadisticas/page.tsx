import { AnalisisAhorroDashboard } from "@/components/ahorros/analisis-dashboard";
import { obtenerMesesAhorro } from "@/lib/ahorros-data";

export default async function AnalisisAhorrosPage() {
  const meses = await obtenerMesesAhorro();
  return <AnalisisAhorroDashboard meses={meses} />;
}
