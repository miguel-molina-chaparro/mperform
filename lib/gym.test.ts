import { describe, expect, it } from "vitest";

import {
  buscarEjercicios,
  calcularRecords,
  diasDesdeGrupo,
  e1rm,
  historialEjercicio,
  inicioSemana,
  mejorasGenerales,
  porSemana,
  rachaSemanas,
  recordsPorSesion,
  resumirSeries,
  seriesPorGrupo,
  slugEjercicio,
  sugerirProgresion,
  textoSeries,
  type Ejercicio,
  type Serie,
  type Sesion,
} from "./gym";

const ej = (id: string, nombre: string, grupos: string[], medida: Ejercicio["medida"] = "fuerza"): Ejercicio => ({
  id,
  nombre,
  grupos,
  medida,
  descripcion: null,
  imagenUrl: null,
});

const banca = ej("banca", "Press banca plano (barra)", ["pecho"]);
const remo = ej("remo", "Remo con barra", ["espalda"]);
const curl = ej("curl", "Curl con mancuernas alterno", ["biceps"]);
const dominadas = ej("dom", "Dominadas (agarre pronado)", ["espalda", "biceps"]);
const plancha = ej("plancha", "Plancha frontal", ["core"], "tiempo");
const cinta = ej("cinta", "Cinta de correr", ["cardio"], "cardio");
const catalogo = [banca, remo, curl, dominadas, plancha, cinta];
const mapa = new Map(catalogo.map((e) => [e.id, e]));

const s = (peso: number | null, reps: number | null): Serie => ({ peso, reps, segundos: null, distancia: null });
const sesion = (id: string, fecha: string, ejercicios: [string, Serie[]][]): Sesion => ({
  id,
  fecha,
  notas: null,
  ejercicios: ejercicios.map(([ejercicioId, series]) => ({ ejercicioId, notas: null, series })),
});

describe("buscador", () => {
  it("ignora tildes y mayusculas y prioriza los que empiezan por la busqueda", () => {
    expect(buscarEjercicios(catalogo, "PRESS").map((e) => e.id)).toEqual(["banca"]);
    expect(buscarEjercicios(catalogo, "barra").map((e) => e.id)).toEqual(["banca", "remo"]);
    expect(buscarEjercicios(catalogo, "mancuerna curl").map((e) => e.id)).toEqual(["curl"]);
    expect(buscarEjercicios(catalogo, "", "biceps").map((e) => e.id)).toEqual(["curl", "dom"]);
  });

  it("genera el nombre de archivo de la imagen", () => {
    expect(slugEjercicio("Press banca plano (barra)")).toBe("press-banca-plano-barra");
    expect(slugEjercicio("Prensa de piernas (45°)")).toBe("prensa-de-piernas-45");
    expect(slugEjercicio("Elevación de talones / Smith")).toBe("elevacion-de-talones-smith");
  });
});

describe("series", () => {
  it("calcula 1RM estimado, volumen y mejor serie", () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(100, 10)).toBe(133.3);
    const r = resumirSeries([s(60, 10), s(65, 8), s(65, 6), s(null, null)]);
    expect(r).toMatchObject({ series: 3, reps: 24, volumen: 1510, pesoMax: 65, repsConPesoMax: 8 });
    expect(r.e1rm).toBe(82.3);
  });

  it("resume las series en texto", () => {
    expect(textoSeries([s(60, 10), s(60, 10), s(60, 10)], "fuerza")).toBe("3 × 10 · 60 kg");
    expect(textoSeries([s(60, 10), s(62.5, 8)], "fuerza")).toBe("60×10, 62,5×8");
    expect(textoSeries([s(null, 12), s(null, 10)], "fuerza")).toBe("12 reps, 10 reps");
    expect(
      textoSeries([{ peso: null, reps: null, segundos: 1800, distancia: 5.2 }], "cardio"),
    ).toBe("30 min · 5,2 km");
  });
});

describe("progresion", () => {
  const historial = (series: Serie[][]) =>
    historialEjercicio(
      series.map((ss, i) => sesion(`s${i}`, `2026-11-${String(i + 1).padStart(2, "0")}`, [["banca", ss]])),
      "banca",
    );

  it("sube peso cuando todas las series llegan al tope del rango", () => {
    const sug = sugerirProgresion(historial([[s(60, 12), s(60, 12), s(60, 12)]]), banca);
    expect(sug).toMatchObject({ tipo: "subir_peso", objetivo: { peso: 62.5, reps: 8 } });
  });

  it("en rangos pesados el tope es 6", () => {
    const sug = sugerirProgresion(historial([[s(100, 6), s(100, 6), s(100, 6)]]), banca);
    expect(sug).toMatchObject({ tipo: "subir_peso", objetivo: { peso: 102.5, reps: 3 } });
  });

  it("si no, pide una repeticion mas con el mismo peso", () => {
    const sug = sugerirProgresion(historial([[s(60, 10), s(60, 9), s(60, 8)]]), banca);
    expect(sug).toMatchObject({ tipo: "subir_reps", objetivo: { peso: 60, reps: 9 } });
  });

  it("detecta estancamiento tras 3 sesiones sin mejorar el 1RM", () => {
    const sug = sugerirProgresion(
      historial([[s(70, 10)], [s(70, 8)], [s(70, 9)], [s(70, 8)]]),
      banca,
    );
    expect(sug).toMatchObject({ tipo: "estancado", objetivo: { peso: 63 } });
  });

  it("mancuernas suben de 2 en 2 y el peso corporal pide lastre al pasar de 15", () => {
    const hCurl = historialEjercicio([sesion("a", "2026-11-01", [["curl", [s(14, 12), s(14, 12)]]])], "curl");
    expect(sugerirProgresion(hCurl, curl)?.objetivo).toEqual({ peso: 16, reps: 8 });
    const hDom = historialEjercicio([sesion("a", "2026-11-01", [["dom", [s(null, 15), s(null, 16)]]])], "dom");
    expect(sugerirProgresion(hDom, dominadas)?.tipo).toBe("lastre");
  });

  it("tiempo y cardio", () => {
    const hPlancha = historialEjercicio(
      [sesion("a", "2026-11-01", [["plancha", [{ peso: null, reps: null, segundos: 60, distancia: null }]]])],
      "plancha",
    );
    expect(sugerirProgresion(hPlancha, plancha)?.objetivo).toEqual({ segundos: 65 });
    const hCinta = historialEjercicio(
      [sesion("a", "2026-11-01", [["cinta", [{ peso: null, reps: null, segundos: 1800, distancia: 5 }]]])],
      "cinta",
    );
    expect(sugerirProgresion(hCinta, cinta)?.objetivo).toEqual({ segundos: 1800, distancia: 5.25 });
  });
});

describe("records", () => {
  const sesiones = [
    sesion("a", "2026-11-02", [["banca", [s(60, 10)]]]),
    sesion("b", "2026-11-05", [["banca", [s(60, 12)]]]),
    sesion("c", "2026-11-09", [["banca", [s(57.5, 10)]]]),
    sesion("d", "2026-11-12", [["banca", [s(65, 6)]]]),
  ];

  it("marca las sesiones con record y calcula los mejores valores", () => {
    expect(recordsPorSesion(sesiones)).toEqual(new Set(["b:banca", "d:banca"]));
    const r = calcularRecords(historialEjercicio(sesiones, "banca"));
    expect(r.pesoMax).toEqual({ valor: 65, reps: 6, fecha: "2026-11-12" });
    expect(r.e1rm).toEqual({ valor: 84, fecha: "2026-11-05" });
  });

  it("excluye la sesion que se esta editando del historial", () => {
    expect(historialEjercicio(sesiones, "banca", "d").map((h) => h.sesionId)).toEqual(["a", "b", "c"]);
  });
});

describe("estadisticas", () => {
  it("agrupa por semanas empezando en lunes", () => {
    expect(inicioSemana("2026-11-30")).toBe("2026-11-30");
    expect(inicioSemana("2026-11-29")).toBe("2026-11-23");
    const sesiones = [
      sesion("a", "2026-11-17", [["banca", [s(60, 10), s(60, 10)]]]),
      sesion("b", "2026-11-24", [["banca", [s(60, 10)]]]),
      sesion("c", "2026-11-30", [["remo", [s(50, 10)]]]),
    ];
    const semanas = porSemana(sesiones, mapa, 3, "2026-12-02");
    expect(semanas.map((w) => [w.inicio, w.entrenos, w.series, w.volumen])).toEqual([
      ["2026-11-16", 1, 2, 1200],
      ["2026-11-23", 1, 1, 600],
      ["2026-11-30", 1, 1, 500],
    ]);
    expect(rachaSemanas(sesiones, "2026-12-02")).toBe(3);
    expect(rachaSemanas(sesiones.slice(0, 2), "2026-12-02")).toBe(2);
  });

  it("cuenta series por grupo (secundario = media) y dias desde el ultimo entreno", () => {
    const sesiones = [sesion("a", "2026-11-20", [["dom", [s(null, 8), s(null, 8)]]])];
    const grupos = new Map(seriesPorGrupo(sesiones, mapa, "2026-11-01").map((g) => [g.grupo, g.series]));
    expect(grupos.get("espalda")).toBe(2);
    expect(grupos.get("biceps")).toBe(1);
    const dias = new Map(diasDesdeGrupo(sesiones, mapa, "2026-11-30").map((d) => [d.grupo, d.dias]));
    expect(dias.get("espalda")).toBe(10);
    expect(dias.get("pecho")).toBeNull();
  });

  it("propone mejoras generales con datos suficientes", () => {
    const empuje = (id: string, fecha: string) => sesion(id, fecha, [["banca", Array(8).fill(s(60, 10))]]);
    const sesiones = [
      empuje("a", "2026-11-05"),
      empuje("b", "2026-11-12"),
      empuje("c", "2026-11-19"),
      sesion("d", "2026-11-26", [["banca", Array(8).fill(s(60, 10))], ["remo", [s(50, 10)]]]),
    ];
    const tipos = mejorasGenerales(sesiones, mapa, "2026-11-30").map((m) => m.tipo);
    expect(tipos).toContain("equilibrio");
    expect(tipos).toContain("frecuencia");
    expect(tipos).toContain("volumen");
    expect(mejorasGenerales(sesiones.slice(0, 2), mapa, "2026-11-30")).toEqual([]);
  });
});
