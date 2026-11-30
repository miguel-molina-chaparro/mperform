import * as XLSX from "xlsx";

import {
  CABECERAS_EXCEL,
  CATEGORIAS_GASTO,
  MESES,
  acumulados,
  calcularAhorro,
  calcularGastos,
  ordenMes,
  type MesAhorroInput,
} from "./ahorros";

const FORMATO_EUROS = "#,##0.00\\ [$€-1]";
const COL = (i: number) => XLSX.utils.encode_col(i);
const PRIMERA_GASTO = 2;
const ULTIMA_GASTO = PRIMERA_GASTO + CATEGORIAS_GASTO.length - 1;
const COL_INGRESOS = ULTIMA_GASTO + 1;
const COL_GASTOS = COL_INGRESOS + 1;
const COL_AHORRO = COL_GASTOS + 1;
const COL_TRIMESTRE = COL_AHORRO + 1;
const COL_SEMESTRE = COL_TRIMESTRE + 1;

/**
 * Genera la hoja con el mismo formato que el Excel original: años de mas
 * reciente a mas antiguo, meses de diciembre a enero, Gastos y Ahorro como
 * formulas y acumulados trimestral/semestral en celdas combinadas.
 * El año mas reciente se exporta completo (con los meses futuros vacios) y el
 * mas antiguo empieza en su primer mes con datos.
 */
export function construirHojaAhorros(meses: MesAhorroInput[]): XLSX.WorkSheet {
  const hoja: XLSX.WorkSheet = {};
  const merges: XLSX.Range[] = [];
  const porClave = new Map(meses.map((m) => [ordenMes(m.anio, m.mes), m]));
  const acum = acumulados(meses);

  const set = (fila: number, col: number, celda: XLSX.CellObject) => {
    hoja[XLSX.utils.encode_cell({ r: fila, c: col })] = celda;
  };
  const euros = (v: number, f?: string): XLSX.CellObject => ({ t: "n", v, z: FORMATO_EUROS, ...(f ? { f } : {}) });

  CABECERAS_EXCEL.forEach((titulo, c) => set(0, c, { t: "s", v: titulo }));

  const anios = [...new Set(meses.map((m) => m.anio))].sort((a, b) => b - a);
  const anioMin = anios[anios.length - 1];
  const mesMin = anioMin === undefined ? 1 : Math.min(...meses.filter((m) => m.anio === anioMin).map((m) => m.mes));

  let fila = 1;
  for (const anio of anios) {
    const ultimoMes = anio === anioMin ? mesMin : 1;
    const filaInicioAnio = fila;
    const filaDeMes = new Map<number, number>();

    for (let mes = 12; mes >= ultimoMes; mes -= 1) {
      filaDeMes.set(mes, fila);
      set(fila, 1, { t: "s", v: MESES[mes - 1] });
      const datos = porClave.get(ordenMes(anio, mes));
      if (datos) {
        const r = fila + 1;
        CATEGORIAS_GASTO.forEach((c, i) => {
          const valor = datos[c.key];
          if (valor !== null) set(fila, PRIMERA_GASTO + i, euros(valor));
        });
        if (datos.ingresos !== null) set(fila, COL_INGRESOS, euros(datos.ingresos));
        set(fila, COL_GASTOS, euros(calcularGastos(datos), `SUM(${COL(PRIMERA_GASTO)}${r}:${COL(ULTIMA_GASTO)}${r})`));
        if (datos.ahorroManual !== null) {
          set(fila, COL_AHORRO, euros(datos.ahorroManual));
        } else {
          const restas = CATEGORIAS_GASTO.map((_, i) => `-${COL(PRIMERA_GASTO + i)}${r}`).join("");
          set(fila, COL_AHORRO, euros(calcularAhorro(datos), `${restas}+${COL(COL_INGRESOS)}${r}`));
        }
      }
      fila += 1;
    }

    set(filaInicioAnio, 0, { t: "n", v: anio });
    merges.push({ s: { r: filaInicioAnio, c: 0 }, e: { r: fila - 1, c: 0 } });

    const grupo = (inicio: number, tamano: number, col: number, valor: number) => {
      const filas = Array.from({ length: tamano }, (_, i) => filaDeMes.get(inicio - i));
      if (filas.some((f) => f === undefined)) return;
      const conDatos = Array.from({ length: tamano }, (_, i) => porClave.has(ordenMes(anio, inicio - i)));
      if (!conDatos.some(Boolean)) return;
      const primera = filas[0]!;
      const ultima = filas[tamano - 1]!;
      set(primera, col, euros(valor, `SUM(${COL(COL_AHORRO)}${primera + 1}:${COL(COL_AHORRO)}${ultima + 1})`));
      merges.push({ s: { r: primera, c: col }, e: { r: ultima, c: col } });
    };
    for (const inicio of [12, 9, 6, 3]) grupo(inicio, 3, COL_TRIMESTRE, acum.trimestre(anio, inicio));
    for (const inicio of [12, 6]) grupo(inicio, 6, COL_SEMESTRE, acum.semestre(anio, inicio));
  }

  hoja["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(fila - 1, 0), c: COL_SEMESTRE } });
  hoja["!merges"] = merges;
  hoja["!cols"] = CABECERAS_EXCEL.map((titulo, i) => ({ wch: i < 2 ? 11 : Math.max(12, titulo.length + 2) }));
  return hoja;
}

export function construirLibroAhorros(meses: MesAhorroInput[]): XLSX.WorkBook {
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, construirHojaAhorros(meses), "Hoja1");
  return libro;
}
