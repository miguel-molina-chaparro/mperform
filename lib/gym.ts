export const GRUPOS_MUSCULARES = [
  { key: "pecho", label: "Pecho" },
  { key: "espalda", label: "Espalda" },
  { key: "hombros", label: "Hombros" },
  { key: "trapecio", label: "Trapecio" },
  { key: "biceps", label: "Bíceps" },
  { key: "triceps", label: "Tríceps" },
  { key: "antebrazos", label: "Antebrazos" },
  { key: "cuadriceps", label: "Cuádriceps" },
  { key: "isquiotibiales", label: "Isquiotibiales" },
  { key: "gluteos", label: "Glúteos" },
  { key: "aductores", label: "Aductores y abductores" },
  { key: "gemelos", label: "Gemelos" },
  { key: "core", label: "Abdominales / Core" },
  { key: "lumbar", label: "Lumbar" },
  { key: "funcional", label: "Cuerpo completo" },
  { key: "cardio", label: "Cardio" },
] as const;

export type GrupoMuscular = (typeof GRUPOS_MUSCULARES)[number]["key"];
export const CLAVES_GRUPO = GRUPOS_MUSCULARES.map((g) => g.key) as GrupoMuscular[];

export const MEDIDAS = [
  { key: "fuerza", label: "Peso y repeticiones" },
  { key: "tiempo", label: "Tiempo" },
  { key: "cardio", label: "Cardio (tiempo y distancia)" },
] as const;
export type Medida = (typeof MEDIDAS)[number]["key"];

export type Ejercicio = {
  id: string;
  nombre: string;
  grupos: string[];
  medida: Medida;
  descripcion: string | null;
  imagenUrl: string | null;
};

export type Serie = {
  reps: number | null;
  peso: number | null;
  segundos: number | null;
  distancia: number | null;
};

export type EjercicioSesion = { ejercicioId: string; notas: string | null; series: Serie[] };
export type SesionInput = { fecha: string; notas: string | null; ejercicios: EjercicioSesion[] };
export type Sesion = SesionInput & { id: string };

export function nombreGrupo(key: string): string {
  return GRUPOS_MUSCULARES.find((g) => g.key === key)?.label ?? key;
}

// ---------------------------------------------------------------------------
// Busqueda

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Nombre de archivo esperado para la imagen de un ejercicio: "press-banca-plano-barra". */
export function slugEjercicio(nombre: string): string {
  return normalizar(nombre)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Sin tildes ni mayusculas; todas las palabras deben aparecer. Primero los que empiezan por la busqueda. */
export function buscarEjercicios(catalogo: Ejercicio[], consulta: string, grupo?: string | null): Ejercicio[] {
  const q = normalizar(consulta);
  const palabras = q.split(" ").filter(Boolean);
  return catalogo
    .filter((e) => !grupo || e.grupos.includes(grupo))
    .map((e) => ({ e, n: normalizar(e.nombre) }))
    .filter(({ n }) => palabras.every((p) => n.includes(p)))
    .sort((a, b) => {
      const pa = q && a.n.startsWith(q) ? 0 : 1;
      const pb = q && b.n.startsWith(q) ? 0 : 1;
      return pa - pb || a.n.localeCompare(b.n);
    })
    .map(({ e }) => e);
}

// ---------------------------------------------------------------------------
// Series

export function serieVacia(serie: Serie): boolean {
  return serie.reps === null && serie.peso === null && serie.segundos === null && serie.distancia === null;
}

/** 1RM estimado (Epley). Por encima de ~12 repeticiones pierde precision. */
export function e1rm(peso: number | null, reps: number | null): number {
  if (!peso || !reps || reps <= 0) return 0;
  if (reps === 1) return peso;
  return Math.round(peso * (1 + reps / 30) * 10) / 10;
}

export type ResumenSeries = {
  series: number;
  reps: number;
  volumen: number;
  pesoMax: number | null;
  repsConPesoMax: number | null;
  repsMax: number | null;
  e1rm: number;
  segundos: number;
  segundosMax: number | null;
  distancia: number;
};

export function resumirSeries(series: Serie[]): ResumenSeries {
  const validas = series.filter((s) => !serieVacia(s));
  let pesoMax: number | null = null;
  let repsConPesoMax: number | null = null;
  for (const s of validas) {
    if (s.peso === null) continue;
    if (pesoMax === null || s.peso > pesoMax || (s.peso === pesoMax && (s.reps ?? 0) > (repsConPesoMax ?? 0))) {
      pesoMax = s.peso;
      repsConPesoMax = s.reps;
    }
  }
  const reps = validas.map((s) => s.reps).filter((r): r is number => r !== null);
  const segundos = validas.map((s) => s.segundos).filter((r): r is number => r !== null);
  return {
    series: validas.length,
    reps: reps.reduce((a, b) => a + b, 0),
    volumen: Math.round(validas.reduce((suma, s) => suma + (s.reps ?? 0) * (s.peso ?? 0), 0) * 10) / 10,
    pesoMax,
    repsConPesoMax,
    repsMax: reps.length ? Math.max(...reps) : null,
    e1rm: Math.max(0, ...validas.map((s) => e1rm(s.peso, s.reps))),
    segundos: segundos.reduce((a, b) => a + b, 0),
    segundosMax: segundos.length ? Math.max(...segundos) : null,
    distancia: Math.round(validas.reduce((suma, s) => suma + (s.distancia ?? 0), 0) * 100) / 100,
  };
}

const formatoNumero = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2, useGrouping: "always" });

/** 62.5 -> "62,5"; 60 -> "60". */
export function formatoPeso(kg: number): string {
  return formatoNumero.format(kg);
}

export function formatoDuracion(segundos: number): string {
  if (segundos < 60) return `${segundos} s`;
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return s === 0 ? `${m} min` : `${m}:${String(s).padStart(2, "0")} min`;
}

export function textoSerie(serie: Serie, medida: Medida): string {
  if (medida === "cardio") {
    const partes = [];
    if (serie.segundos !== null) partes.push(formatoDuracion(serie.segundos));
    if (serie.distancia !== null) partes.push(`${formatoPeso(serie.distancia)} km`);
    return partes.join(" · ") || "—";
  }
  if (medida === "tiempo") {
    const t = serie.segundos !== null ? formatoDuracion(serie.segundos) : "—";
    return serie.peso ? `${t} · ${formatoPeso(serie.peso)} kg` : t;
  }
  if (serie.peso) return `${formatoPeso(serie.peso)}×${serie.reps ?? "?"}`;
  return serie.reps !== null ? `${serie.reps} reps` : "—";
}

/** "3 × 10 · 60 kg" si todas las series son iguales; si no, "60×10, 62,5×8". */
export function textoSeries(series: Serie[], medida: Medida): string {
  const validas = series.filter((s) => !serieVacia(s));
  if (validas.length === 0) return "Sin series";
  const iguales = validas.every((s) => textoSerie(s, medida) === textoSerie(validas[0], medida));
  if (iguales && validas.length > 1 && medida === "fuerza") {
    const s = validas[0];
    return s.peso ? `${validas.length} × ${s.reps ?? "?"} · ${formatoPeso(s.peso)} kg` : `${validas.length} × ${s.reps ?? "?"} reps`;
  }
  if (iguales && validas.length > 1) return `${validas.length} × ${textoSerie(validas[0], medida)}`;
  return validas.map((s) => textoSerie(s, medida)).join(", ");
}

// ---------------------------------------------------------------------------
// Historial y records

export type RegistroEjercicio = { sesionId: string; fecha: string; series: Serie[]; resumen: ResumenSeries };

/** Sesiones en las que aparece el ejercicio, de la mas antigua a la mas reciente. */
export function historialEjercicio(sesiones: Sesion[], ejercicioId: string, excluirSesionId?: string | null) {
  const registros: RegistroEjercicio[] = [];
  for (const sesion of ordenarSesiones(sesiones)) {
    if (sesion.id === excluirSesionId) continue;
    const series = sesion.ejercicios.filter((e) => e.ejercicioId === ejercicioId).flatMap((e) => e.series);
    const validas = series.filter((s) => !serieVacia(s));
    if (validas.length > 0) registros.push({ sesionId: sesion.id, fecha: sesion.fecha, series: validas, resumen: resumirSeries(validas) });
  }
  return registros;
}

export function ordenarSesiones<T extends { fecha: string; id: string }>(sesiones: T[], orden: "asc" | "desc" = "asc"): T[] {
  const signo = orden === "asc" ? 1 : -1;
  return [...sesiones].sort((a, b) => signo * (a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id)));
}

export type Records = {
  pesoMax: { valor: number; reps: number | null; fecha: string } | null;
  e1rm: { valor: number; fecha: string } | null;
  volumen: { valor: number; fecha: string } | null;
  repsMax: { valor: number; fecha: string } | null;
  segundosMax: { valor: number; fecha: string } | null;
  distanciaMax: { valor: number; fecha: string } | null;
};

export function calcularRecords(historial: RegistroEjercicio[]): Records {
  const r: Records = { pesoMax: null, e1rm: null, volumen: null, repsMax: null, segundosMax: null, distanciaMax: null };
  for (const { fecha, resumen } of historial) {
    if (resumen.pesoMax !== null && (!r.pesoMax || resumen.pesoMax > r.pesoMax.valor)) {
      r.pesoMax = { valor: resumen.pesoMax, reps: resumen.repsConPesoMax, fecha };
    }
    if (resumen.e1rm > 0 && (!r.e1rm || resumen.e1rm > r.e1rm.valor)) r.e1rm = { valor: resumen.e1rm, fecha };
    if (resumen.volumen > 0 && (!r.volumen || resumen.volumen > r.volumen.valor)) r.volumen = { valor: resumen.volumen, fecha };
    if (resumen.repsMax !== null && (!r.repsMax || resumen.repsMax > r.repsMax.valor)) r.repsMax = { valor: resumen.repsMax, fecha };
    if (resumen.segundosMax !== null && (!r.segundosMax || resumen.segundosMax > r.segundosMax.valor)) {
      r.segundosMax = { valor: resumen.segundosMax, fecha };
    }
    if (resumen.distancia > 0 && (!r.distanciaMax || resumen.distancia > r.distanciaMax.valor)) {
      r.distanciaMax = { valor: resumen.distancia, fecha };
    }
  }
  return r;
}

/**
 * Claves "sesionId:ejercicioId" de los ejercicios con record personal en esa sesion
 * (mas peso, mas 1RM estimado, o mas reps/tiempo si no hay peso) respecto a todo lo anterior.
 */
export function recordsPorSesion(sesiones: Sesion[]): Set<string> {
  const mejor = new Map<string, { peso: number; e1rm: number; reps: number; segundos: number }>();
  const conRecord = new Set<string>();
  for (const sesion of ordenarSesiones(sesiones)) {
    const porEjercicio = new Map<string, Serie[]>();
    for (const e of sesion.ejercicios) porEjercicio.set(e.ejercicioId, [...(porEjercicio.get(e.ejercicioId) ?? []), ...e.series]);
    for (const [ejercicioId, series] of porEjercicio) {
      const r = resumirSeries(series);
      if (r.series === 0) continue;
      const actual = { peso: r.pesoMax ?? 0, e1rm: r.e1rm, reps: r.repsMax ?? 0, segundos: r.segundosMax ?? 0 };
      const previo = mejor.get(ejercicioId);
      if (previo) {
        const supera =
          actual.peso > previo.peso ||
          actual.e1rm > previo.e1rm ||
          (actual.peso === 0 && previo.peso === 0 && (actual.reps > previo.reps || actual.segundos > previo.segundos));
        if (supera) conRecord.add(`${sesion.id}:${ejercicioId}`);
      }
      mejor.set(ejercicioId, {
        peso: Math.max(previo?.peso ?? 0, actual.peso),
        e1rm: Math.max(previo?.e1rm ?? 0, actual.e1rm),
        reps: Math.max(previo?.reps ?? 0, actual.reps),
        segundos: Math.max(previo?.segundos ?? 0, actual.segundos),
      });
    }
  }
  return conRecord;
}

// ---------------------------------------------------------------------------
// Progresion

export type Sugerencia = {
  tipo: "subir_peso" | "subir_reps" | "estancado" | "lastre" | "tiempo" | "cardio";
  titulo: string;
  detalle: string;
  /** Valores para rellenar las series con un clic. */
  objetivo?: Partial<Serie>;
};

const redondearMedio = (kg: number) => Math.round(kg * 2) / 2;

/** Salto de peso razonable segun el tipo de ejercicio y la carga actual. */
export function incrementoPeso(nombre: string, peso: number): number {
  const n = normalizar(nombre);
  if (n.includes("mancuerna")) return peso < 10 ? 1 : 2;
  if (peso < 15) return 1;
  return 2.5;
}

function mediana(valores: number[]): number {
  const v = [...valores].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/**
 * Doble progresion: con el peso de trabajo se suben repeticiones hasta el tope del rango
 * (12, o 6 si se entrena pesado) y entonces se sube el peso y se vuelve al minimo del rango.
 * Tres sesiones sin mejorar el 1RM estimado se consideran estancamiento.
 */
export function sugerirProgresion(historial: RegistroEjercicio[], ejercicio: Pick<Ejercicio, "nombre" | "medida">): Sugerencia | null {
  const ultimo = historial.at(-1);
  if (!ultimo) return null;
  const series = ultimo.series;

  if (ejercicio.medida === "cardio") {
    const r = ultimo.resumen;
    const minutos = Math.round(r.segundos / 60);
    if (r.distancia > 0 && r.segundos > 0) {
      const objetivo = Math.round(r.distancia * 1.05 * 100) / 100;
      return {
        tipo: "cardio",
        titulo: `${formatoPeso(objetivo)} km en ${minutos} min`,
        detalle: `La última vez hiciste ${formatoPeso(r.distancia)} km en ${minutos} min. Busca un 5 % más de distancia en el mismo tiempo.`,
        objetivo: { segundos: r.segundos, distancia: objetivo },
      };
    }
    return {
      tipo: "cardio",
      titulo: `${minutos + 5} min`,
      detalle: `La última vez fueron ${minutos} min. Suma 5 minutos o apunta la distancia para medir el ritmo.`,
      objetivo: { segundos: r.segundos + 300 },
    };
  }

  if (ejercicio.medida === "tiempo") {
    const max = ultimo.resumen.segundosMax ?? 0;
    const objetivo = max + Math.max(5, Math.round(max * 0.1 / 5) * 5);
    return {
      tipo: "tiempo",
      titulo: `${formatoDuracion(objetivo)} por serie`,
      detalle: `Tu mejor serie fue de ${formatoDuracion(max)}. Intenta aguantar ${formatoDuracion(objetivo)}.`,
      objetivo: { segundos: objetivo },
    };
  }

  const pesoTrabajo = ultimo.resumen.pesoMax;
  const repsTrabajo = series
    .filter((s) => (pesoTrabajo ? s.peso === pesoTrabajo : true))
    .map((s) => s.reps ?? 0);
  const minReps = Math.min(...repsTrabajo);

  if (!pesoTrabajo) {
    if (minReps >= 15) {
      return {
        tipo: "lastre",
        titulo: "Añade lastre",
        detalle: `Ya haces ${minReps}+ repeticiones por serie. Añade 2,5–5 kg y vuelve a 8 repeticiones.`,
        objetivo: { peso: 2.5, reps: 8 },
      };
    }
    return {
      tipo: "subir_reps",
      titulo: `${minReps + 1} reps por serie`,
      detalle: `La última vez tu serie más floja fue de ${minReps} repeticiones. Intenta ${minReps + 1} en todas.`,
      objetivo: { reps: minReps + 1 },
    };
  }

  const tope = mediana(repsTrabajo) <= 6 ? 6 : 12;
  const suelo = tope === 6 ? 3 : 8;

  if (minReps >= tope) {
    const nuevo = redondearMedio(pesoTrabajo + incrementoPeso(ejercicio.nombre, pesoTrabajo));
    return {
      tipo: "subir_peso",
      titulo: `Sube a ${formatoPeso(nuevo)} kg`,
      detalle: `Has hecho ${minReps}+ repeticiones en todas las series con ${formatoPeso(pesoTrabajo)} kg. Sube a ${formatoPeso(nuevo)} kg y vuelve a ${suelo} repeticiones.`,
      objetivo: { peso: nuevo, reps: suelo },
    };
  }

  if (historial.length >= 4) {
    const recientes = historial.slice(-3).map((h) => h.resumen.e1rm);
    const anteriores = historial.slice(0, -3).map((h) => h.resumen.e1rm);
    const mejorAnterior = Math.max(...anteriores);
    if (Math.max(...recientes) <= mejorAnterior) {
      const descarga = redondearMedio(pesoTrabajo * 0.9);
      return {
        tipo: "estancado",
        titulo: "Estancado: haz una descarga",
        detalle: `Llevas 3 sesiones sin superar tu 1RM estimado (${formatoPeso(mejorAnterior)} kg). Baja a ${formatoPeso(descarga)} kg una sesión o cambia el rango de repeticiones.`,
        objetivo: { peso: descarga, reps: Math.max(suelo, minReps) },
      };
    }
  }

  return {
    tipo: "subir_reps",
    titulo: `${formatoPeso(pesoTrabajo)} kg × ${Math.min(minReps + 1, tope)}`,
    detalle: `Mantén ${formatoPeso(pesoTrabajo)} kg y busca ${Math.min(minReps + 1, tope)} repeticiones en cada serie. Al llegar a ${tope} en todas, toca subir peso.`,
    objetivo: { peso: pesoTrabajo, reps: Math.min(minReps + 1, tope) },
  };
}

// ---------------------------------------------------------------------------
// Estadisticas

const DIA_MS = 86_400_000;

function aUTC(fecha: string): number {
  const [a, m, d] = fecha.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
}

function aClave(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Lunes de la semana de la fecha (yyyy-mm-dd). */
export function inicioSemana(fecha: string): string {
  const ms = aUTC(fecha);
  const dia = (new Date(ms).getUTCDay() + 6) % 7;
  return aClave(ms - dia * DIA_MS);
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aUTC(hasta) - aUTC(desde)) / DIA_MS);
}

export function resumenSesion(sesion: Sesion, catalogo: Map<string, Ejercicio>) {
  let series = 0;
  let volumen = 0;
  const grupos = new Set<string>();
  for (const e of sesion.ejercicios) {
    const r = resumirSeries(e.series);
    series += r.series;
    volumen += r.volumen;
    const grupo = catalogo.get(e.ejercicioId)?.grupos[0];
    if (grupo && r.series > 0) grupos.add(grupo);
  }
  return { series, volumen: Math.round(volumen), grupos: Array.from(grupos) };
}

/** Ultimas N semanas (incluida la actual) con entrenos, series y volumen. */
export function porSemana(sesiones: Sesion[], catalogo: Map<string, Ejercicio>, semanas: number, hoy: string) {
  const actual = aUTC(inicioSemana(hoy));
  const filas = Array.from({ length: semanas }, (_, i) => {
    const inicio = aClave(actual - (semanas - 1 - i) * 7 * DIA_MS);
    return { inicio, etiqueta: `${inicio.slice(8, 10)}/${inicio.slice(5, 7)}`, entrenos: 0, series: 0, volumen: 0 };
  });
  const indice = new Map(filas.map((f, i) => [f.inicio, i]));
  for (const sesion of sesiones) {
    const i = indice.get(inicioSemana(sesion.fecha));
    if (i === undefined) continue;
    const r = resumenSesion(sesion, catalogo);
    filas[i].entrenos += 1;
    filas[i].series += r.series;
    filas[i].volumen += r.volumen;
  }
  return filas;
}

/** Semanas seguidas con al menos un entreno, contando hacia atras desde esta (o la pasada si esta aun no hay). */
export function rachaSemanas(sesiones: Sesion[], hoy: string): number {
  const semanas = new Set(sesiones.map((s) => inicioSemana(s.fecha)));
  let cursor = aUTC(inicioSemana(hoy));
  if (!semanas.has(aClave(cursor))) cursor -= 7 * DIA_MS;
  let racha = 0;
  while (semanas.has(aClave(cursor))) {
    racha += 1;
    cursor -= 7 * DIA_MS;
  }
  return racha;
}

/**
 * Series por grupo muscular desde `desde` (incluido). El grupo principal cuenta 1 serie y
 * los secundarios media, como se suele hacer al contar volumen semanal.
 */
export function seriesPorGrupo(sesiones: Sesion[], catalogo: Map<string, Ejercicio>, desde: string) {
  const cuenta = new Map<string, number>(CLAVES_GRUPO.map((g) => [g, 0]));
  for (const sesion of sesiones) {
    if (sesion.fecha < desde) continue;
    for (const e of sesion.ejercicios) {
      const ejercicio = catalogo.get(e.ejercicioId);
      if (!ejercicio) continue;
      const n = e.series.filter((s) => !serieVacia(s)).length;
      ejercicio.grupos.forEach((g, i) => cuenta.set(g, (cuenta.get(g) ?? 0) + (i === 0 ? n : n / 2)));
    }
  }
  return Array.from(cuenta.entries()).map(([grupo, series]) => ({ grupo, series }));
}

/** Dias desde la ultima vez que se entreno cada grupo (como principal). null si nunca. */
export function diasDesdeGrupo(sesiones: Sesion[], catalogo: Map<string, Ejercicio>, hoy: string) {
  const ultimo = new Map<string, string>();
  for (const sesion of sesiones) {
    for (const e of sesion.ejercicios) {
      const grupo = catalogo.get(e.ejercicioId)?.grupos[0];
      if (!grupo || !e.series.some((s) => !serieVacia(s))) continue;
      if (!ultimo.has(grupo) || ultimo.get(grupo)! < sesion.fecha) ultimo.set(grupo, sesion.fecha);
    }
  }
  return CLAVES_GRUPO.map((grupo): { grupo: string; fecha: string | null; dias: number | null } => {
    const fecha = ultimo.get(grupo);
    return { grupo, fecha: fecha ?? null, dias: fecha ? diasEntre(fecha, hoy) : null };
  });
}

const EMPUJE = ["pecho", "hombros", "triceps"];
const TIRON = ["espalda", "biceps", "trapecio"];
const GRUPOS_CLAVE = ["pecho", "espalda", "hombros", "biceps", "triceps", "cuadriceps", "isquiotibiales", "gluteos", "gemelos", "core"];

export type Mejora = { tipo: "volumen" | "olvidado" | "equilibrio" | "frecuencia"; titulo: string; detalle: string };

/** Avisos generales a partir de las ultimas 4 semanas. Solo si hay suficientes datos para opinar. */
export function mejorasGenerales(sesiones: Sesion[], catalogo: Map<string, Ejercicio>, hoy: string): Mejora[] {
  const desde = aClave(aUTC(hoy) - 27 * DIA_MS);
  const recientes = sesiones.filter((s) => s.fecha >= desde && s.fecha <= hoy);
  if (recientes.length < 3) return [];
  const mejoras: Mejora[] = [];

  const porGrupo = new Map(seriesPorGrupo(recientes, catalogo, desde).map((g) => [g.grupo, g.series / 4]));
  const entrenados = GRUPOS_CLAVE.filter((g) => (porGrupo.get(g) ?? 0) > 0);
  for (const g of entrenados) {
    const semanal = porGrupo.get(g) ?? 0;
    if (semanal < 6) {
      mejoras.push({
        tipo: "volumen",
        titulo: `Poco volumen de ${nombreGrupo(g).toLowerCase()}`,
        detalle: `Haces unas ${formatoPeso(Math.round(semanal * 10) / 10)} series a la semana. Para crecer se suelen recomendar 10–20.`,
      });
    } else if (semanal > 25) {
      mejoras.push({
        tipo: "volumen",
        titulo: `Mucho volumen de ${nombreGrupo(g).toLowerCase()}`,
        detalle: `Unas ${Math.round(semanal)} series semanales. Por encima de ~20 la recuperación suele resentirse.`,
      });
    }
  }

  const dias = new Map(diasDesdeGrupo(sesiones, catalogo, hoy).map((d) => [d.grupo, d.dias]));
  for (const g of GRUPOS_CLAVE) {
    const d = dias.get(g);
    if (d !== null && d !== undefined && d >= 14) {
      mejoras.push({
        tipo: "olvidado",
        titulo: `${nombreGrupo(g)}: ${d} días sin entrenar`,
        detalle: "Mételo en tu próximo entreno para no perder lo ganado.",
      });
    }
  }

  const empuje = EMPUJE.reduce((s, g) => s + (porGrupo.get(g) ?? 0), 0);
  const tiron = TIRON.reduce((s, g) => s + (porGrupo.get(g) ?? 0), 0);
  if (empuje > 0 && tiron > 0 && (empuje / tiron > 1.5 || tiron / empuje > 1.5)) {
    const masEmpuje = empuje > tiron;
    mejoras.push({
      tipo: "equilibrio",
      titulo: masEmpuje ? "Más empuje que tirón" : "Más tirón que empuje",
      detalle: `${Math.round(empuje)} series de empuje frente a ${Math.round(tiron)} de tirón por semana. ${
        masEmpuje ? "Añade remos o dominadas" : "Añade press o fondos"
      } para equilibrar y cuidar los hombros.`,
    });
  }

  const frecuencia = recientes.length / 4;
  if (frecuencia < 2) {
    mejoras.push({
      tipo: "frecuencia",
      titulo: "Entrenas menos de 2 días por semana",
      detalle: `Media de ${formatoPeso(Math.round(frecuencia * 10) / 10)} entrenos semanales en el último mes. Con 3–4 días progresarás más rápido.`,
    });
  }

  return mejoras;
}
