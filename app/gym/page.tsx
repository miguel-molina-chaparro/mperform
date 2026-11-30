import { Dumbbell, Flame, ListChecks, Medal, TrendingUp } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

const IDEAS = [
  { icon: ListChecks, titulo: "Rutinas", texto: "Tus días de entreno con sus ejercicios." },
  { icon: Dumbbell, titulo: "Series y pesos", texto: "Apunta repeticiones y kilos en cada sesión." },
  { icon: TrendingUp, titulo: "Progresión", texto: "Gráficas de cómo sube cada ejercicio." },
  { icon: Medal, titulo: "Récords", texto: "Tus mejores marcas, siempre a mano." },
];

export default function GymPage() {
  return (
    <main className="container mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-6">
      <PageHeader icon={Dumbbell} title="Forja" description="Tu seguimiento del gimnasio. Muy pronto." />

      <div className="bg-brand-gradient relative overflow-hidden rounded-3xl p-8 text-white shadow-[0_24px_48px_-24px_var(--brand)] sm:p-10">
        <div className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-white/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 size-56 rounded-full bg-white/10 blur-3xl" />
        <Flame className="relative size-10" />
        <h2 className="relative mt-4 text-3xl font-bold sm:text-4xl">Estamos calentando</h2>
        <p className="relative mt-2 max-w-xl text-white/85">
          Esta sección está en construcción. Aquí podrás registrar tus entrenos y ver cómo progresas.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {IDEAS.map(({ icon: Icon, titulo, texto }) => (
          <Card key={titulo}>
            <CardContent className="space-y-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[color-mix(in_oklch,var(--brand),transparent_85%)] text-brand">
                <Icon className="size-5" />
              </span>
              <p className="font-heading font-semibold">{titulo}</p>
              <p className="text-sm text-muted-foreground">{texto}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
