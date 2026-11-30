"use client";

import { useMemo, useState, useTransition } from "react";
import { format } from "date-fns";
import { CalendarCheck, Dumbbell, Flame, Weight, Zap } from "lucide-react";
import { toast } from "sonner";

import { eliminarSesionAction } from "@/app/gym/actions";
import { EntrenoEditor, estadoVacio, sesionAEstado, type EstadoEditor } from "@/components/gym/entreno-editor";
import { HistorialEntrenos } from "@/components/gym/historial-entrenos";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { diasEntre, formatoPeso, inicioSemana, ordenarSesiones, rachaSemanas, resumenSesion, type Ejercicio, type Sesion } from "@/lib/gym";
import { reportarErrorCliente } from "@/lib/reportar-error-cliente";

type Props = { catalogo: Ejercicio[]; sesiones: Sesion[] };

function cuandoFue(dias: number): string {
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Ayer";
  return `Hace ${dias} días`;
}

export function EntrenosDashboard({ catalogo: catalogoInicial, sesiones: sesionesIniciales }: Props) {
  const hoy = format(new Date(), "yyyy-MM-dd");
  const [catalogo, setCatalogo] = useState(catalogoInicial);
  const [sesiones, setSesiones] = useState(sesionesIniciales);
  const porId = useMemo(() => new Map(catalogo.map((e) => [e.id, e])), [catalogo]);

  // Si hoy ya hay entreno se abre para seguir apuntando; si no, uno nuevo.
  const [editor, setEditor] = useState<{ clave: number; inicial: EstadoEditor }>(() => {
    const deHoy = sesionesIniciales.find((s) => s.fecha === hoy);
    return {
      clave: 0,
      inicial: deHoy ? sesionAEstado(deHoy, new Map(catalogoInicial.map((e) => [e.id, e]))) : estadoVacio(hoy),
    };
  });
  const [editandoId, setEditandoId] = useState<string | null>(editor.inicial.id);
  const [pendiente, startTransition] = useTransition();

  const cargar = (inicial: EstadoEditor) => {
    setEditor((prev) => ({ clave: prev.clave + 1, inicial }));
    setEditandoId(inicial.id);
    document.getElementById("editor-entreno")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const kpis = useMemo(() => {
    const mes = hoy.slice(0, 7);
    const semana = inicioSemana(hoy);
    const ultima = ordenarSesiones(sesiones, "desc")[0];
    return {
      delMes: sesiones.filter((s) => s.fecha.startsWith(mes)).length,
      racha: rachaSemanas(sesiones, hoy),
      volumenSemana: sesiones
        .filter((s) => s.fecha >= semana && s.fecha <= hoy)
        .reduce((suma, s) => suma + resumenSesion(s, porId).volumen, 0),
      diasDesdeUltimo: ultima ? diasEntre(ultima.fecha, hoy) : null,
    };
  }, [sesiones, porId, hoy]);

  const eliminar = (sesion: Sesion) => {
    startTransition(async () => {
      try {
        const r = await eliminarSesionAction(sesion.id);
        if (!r.ok) {
          toast.error(r.message);
          return;
        }
        setSesiones((prev) => prev.filter((s) => s.id !== sesion.id));
        if (sesion.id === editandoId) cargar(estadoVacio(hoy));
        toast.success("Entreno eliminado");
      } catch (error) {
        reportarErrorCliente("accion.eliminarSesionGym", error, { id: sesion.id });
        toast.error("No se pudo contactar con el servidor");
      }
    });
  };

  return (
    <main className="container mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-6">
      <PageHeader icon={Dumbbell} title="Forja" description="Apunta cada ejercicio, serie y peso de tus entrenos." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={CalendarCheck} label="Entrenos este mes" color="var(--brand)">
          {kpis.delMes}
        </StatCard>
        <StatCard icon={Flame} label="Racha" color="var(--brand-2)">
          {kpis.racha} {kpis.racha === 1 ? "semana" : "semanas"}
          <p className="font-sans text-xs font-normal text-muted-foreground">seguidas entrenando</p>
        </StatCard>
        <StatCard icon={Weight} label="Volumen esta semana" color="var(--brand-3)">
          {formatoPeso(kpis.volumenSemana)} kg
        </StatCard>
        <StatCard icon={Zap} label="Último entreno" color="var(--success)">
          {kpis.diasDesdeUltimo === null ? "—" : cuandoFue(kpis.diasDesdeUltimo)}
        </StatCard>
      </div>

      <section id="editor-entreno" className="scroll-mt-40">
        <EntrenoEditor
          key={editor.clave}
          inicial={editor.inicial}
          catalogo={catalogo}
          sesiones={sesiones}
          hoy={hoy}
          onGuardada={(sesion) => {
            setSesiones((prev) => [...prev.filter((s) => s.id !== sesion.id), sesion]);
            setEditandoId(sesion.id);
          }}
          onEjercicioCreado={(ejercicio) => setCatalogo((prev) => [...prev, ejercicio])}
          onNuevo={() => cargar(estadoVacio(hoy))}
          onEditar={(sesion) => cargar(sesionAEstado(sesion, porId))}
        />
      </section>

      <HistorialEntrenos
        sesiones={sesiones}
        catalogo={porId}
        editandoId={editandoId}
        pendiente={pendiente}
        onEditar={(sesion) => cargar(sesionAEstado(sesion, porId))}
        onRepetir={(sesion) => {
          cargar(sesionAEstado(sesion, porId, { vaciar: true, fecha: hoy }));
          toast.info("Entreno copiado para hoy", { description: "Las series están vacías: la columna Anterior te muestra lo que hiciste." });
        }}
        onEliminar={eliminar}
      />
    </main>
  );
}
