import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";

import {
  CABECERAS_EXCEL,
  acumulados,
  calcularAhorro,
  calcularGastos,
  gastosPorCategoria,
  parsearExcelAhorros,
  serieMensual,
  siguienteMes,
  validarCabecerasAhorro,
  type MesAhorroInput,
} from "./ahorros";
import { construirHojaAhorros } from "./ahorros-excel";

const vacio = {
  comida: null,
  luz: null,
  agua: null,
  gas: null,
  coche: null,
  gasolina: null,
  internet: null,
  hipoteca: null,
  comunidad: null,
  especiales: null,
  otros: null,
  ingresos: null,
  ahorroManual: null,
};

const cabecera = [...CABECERAS_EXCEL];

describe("calculos de ahorro", () => {
  it("suma gastos y calcula el ahorro en centimos, sin errores de coma flotante", () => {
    const agosto = {
      ...vacio,
      comida: 0,
      luz: 79.58,
      gas: 22.95,
      gasolina: 103.52,
      internet: 25,
      hipoteca: 529.32,
      comunidad: 81.35,
      especiales: 1004.97,
      otros: 583.12,
      ingresos: 2929.89,
    };
    expect(calcularGastos(agosto)).toBe(2429.81);
    expect(calcularAhorro(agosto)).toBe(500.08);
  });

  it("usa el ahorro manual cuando existe", () => {
    expect(calcularAhorro({ ...vacio, coche: 174, ingresos: 1923.39, ahorroManual: 1452 })).toBe(1452);
  });

  it("acumula por trimestre y semestre naturales", () => {
    const meses: MesAhorroInput[] = [
      { ...vacio, anio: 2026, mes: 7, ingresos: 100 },
      { ...vacio, anio: 2026, mes: 8, ingresos: 50 },
      { ...vacio, anio: 2026, mes: 6, ingresos: 10 },
    ];
    const acum = acumulados(meses);
    expect(acum.trimestre(2026, 9)).toBe(150);
    expect(acum.trimestre(2026, 6)).toBe(10);
    expect(acum.semestre(2026, 12)).toBe(150);
    expect(acum.semestre(2026, 1)).toBe(10);
  });

  it("construye la serie cronologica con el acumulado", () => {
    const serie = serieMensual([
      { ...vacio, anio: 2026, mes: 1, ingresos: 0.1, comida: 0 },
      { ...vacio, anio: 2025, mes: 12, ingresos: 0.2, ahorroManual: 0.2 },
    ]);
    expect(serie.map((p) => p.clave)).toEqual(["2025-12", "2026-01"]);
    expect(serie[1]).toMatchObject({ etiqueta: "ene 26", ahorro: 0.1, acumulado: 0.3 });
    expect(siguienteMes(2026, 12)).toEqual({ anio: 2027, mes: 1 });
  });

  it("promedia categorias solo en meses con desglose", () => {
    const filas = gastosPorCategoria([
      { ...vacio, anio: 2026, mes: 1, comida: 100, luz: 50 },
      { ...vacio, anio: 2026, mes: 2, comida: 200 },
      { ...vacio, anio: 2019, mes: 5, ingresos: 1000, ahorroManual: 600 },
    ]);
    expect(filas.find((f) => f.key === "comida")).toMatchObject({ total: 300, media: 150 });
    expect(filas.find((f) => f.key === "luz")).toMatchObject({ total: 50, media: 25 });
  });
});

describe("importacion del Excel de ahorros", () => {
  it("valida cabeceras sin tildes ni mayusculas", () => {
    expect(validarCabecerasAhorro(cabecera)).toEqual([]);
    expect(validarCabecerasAhorro(["Anio", "MES", ...cabecera.slice(2)])).toEqual([]);
    expect(validarCabecerasAhorro(["Año", "Mes", "Cena"])[0]).toMatch(/^C:/);
  });

  it("arrastra el año, ignora meses vacios y detecta ahorro manual y duplicados", () => {
    const filas: unknown[][] = [
      cabecera,
      [2026, "Diciembre"],
      [null, "Agosto", 0, 79.58, null, 22.95, null, 103.52, 25, 529.32, 81.35, 1004.97, 583.12, 2929.89, 2429.81, 500.08],
      [2020, "Septiembre", null, null, null, null, 174, null, null, null, null, null, null, 1923.39, null, 1452],
      [null, "Septiembre", null, null, null, null, 174, null, null, null, null, null, null, 100, null, 1],
      [null, "Mes raro", 1],
    ];
    const r = parsearExcelAhorros(filas);
    expect(r.vacias).toBe(1);
    expect(r.duplicadas).toBe(1);
    expect(r.invalidas).toBe(1);
    expect(r.meses).toHaveLength(2);
    expect(r.meses[0]).toMatchObject({ anio: 2026, mes: 8, luz: 79.58, agua: null, ahorroManual: null });
    expect(r.meses[1]).toMatchObject({ anio: 2020, mes: 9, coche: 174, ahorroManual: 1452 });
  });

  it("lo exportado se vuelve a importar igual", () => {
    const meses: MesAhorroInput[] = [
      { ...vacio, anio: 2026, mes: 8, comida: 0, luz: 79.58, especiales: -10.5, ingresos: 2929.89 },
      { ...vacio, anio: 2026, mes: 7, comida: 227.38, ingresos: 2686.2 },
      { ...vacio, anio: 2019, mes: 5, ingresos: 1032.22, ahorroManual: 686 },
    ];
    const hoja = construirHojaAhorros(meses);
    const filas = XLSX.utils.sheet_to_json(hoja, { header: 1, raw: true, defval: null }) as unknown[][];
    const r = parsearExcelAhorros(filas);
    expect(r.invalidas).toBe(0);
    expect(r.meses.sort((a, b) => b.anio - a.anio || b.mes - a.mes)).toEqual(meses);
    expect(hoja.P6?.f).toBe("-C6-D6-E6-F6-G6-H6-I6-J6-K6-L6-M6+N6");
    expect(hoja.O6?.f).toBe("SUM(C6:M6)");
    expect(hoja.R2?.f).toBe("SUM(P2:P7)");
  });
});
